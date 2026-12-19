mod world;
use axum::{
    extract::{
        ws::{Message, WebSocket},
        Path, State, WebSocketUpgrade,
    },
    http::StatusCode,
    response::Response,
    routing::{get, post},
    Json, Router,
};
use rand::{thread_rng, Rng};
use serde::Deserialize;
use serde_json::{json, Value};
use std::{
    collections::{BTreeMap, HashMap},
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};
use world::{Body, World, DURATION};
type Shared = Arc<Mutex<Arena>>;
struct Arena {
    rooms: BTreeMap<String, Room>,
    tickets: HashMap<String, Ticket>,
    bots: u32,
    total: usize,
    room_cap: usize,
    seat_cap: usize,
}
struct Room {
    name: String,
    code: String,
    world: World,
    users: HashMap<String, Seat>,
    next: u32,
    empty: Instant,
    result: Option<Value>,
}
struct Seat {
    id: u32,
    online: bool,
    seen: Instant,
}
struct Ticket {
    room: String,
    user: String,
    nickname: String,
    issued: Instant,
}
#[derive(Deserialize)]
struct Join {
    room: String,
    user: String,
    nickname: String,
    code: String,
}
#[derive(Deserialize)]
struct Create {
    name: String,
    private: bool,
}
#[derive(Deserialize)]
struct Input {
    x: f32,
    y: f32,
    #[serde(default)]
    split: bool,
    #[serde(default)]
    eject: bool,
}
fn token() -> String {
    format!("{:032x}", thread_rng().gen::<u128>())
}
async fn rooms(State(state): State<Shared>) -> Json<Value> {
    let a = state.lock().unwrap();
    Json(json!(a.rooms.iter().map(|(id,r)|json!({"id":id,"name":r.name,"private":!r.code.is_empty(),"players":r.users.len(),"seats":a.seat_cap})).collect::<Vec<_>>()))
}
async fn create(
    State(state): State<Shared>,
    Json(req): Json<Create>,
) -> Result<Json<Value>, StatusCode> {
    let mut a = state.lock().unwrap();
    if a.rooms.len() >= a.room_cap {
        return Err(StatusCode::TOO_MANY_REQUESTS);
    }
    if req.name.trim().is_empty() || req.name.chars().count() > 40 {
        return Err(StatusCode::BAD_REQUEST);
    }
    let id = token();
    let code = if req.private {
        token()[..12].to_owned()
    } else {
        String::new()
    };
    let mut w = World::new(thread_rng().gen());
    for i in 0..a.bots {
        w.join(u32::MAX - i, format!("Дрон {}", i + 1), true);
    }
    a.rooms.insert(
        id.clone(),
        Room {
            name: req.name,
            code: code.clone(),
            world: w,
            users: HashMap::new(),
            next: 1,
            empty: Instant::now(),
            result: None,
        },
    );
    Ok(Json(json!({"id":id,"code":code})))
}
async fn issue(
    State(state): State<Shared>,
    Json(req): Json<Join>,
) -> Result<Json<Value>, StatusCode> {
    let mut a = state.lock().unwrap();
    let r = a.rooms.get(&req.room).ok_or(StatusCode::NOT_FOUND)?;
    if r.world.tick >= DURATION {
        return Err(StatusCode::CONFLICT);
    }
    if r.code != req.code {
        return Err(StatusCode::FORBIDDEN);
    }
    if a.tickets.len() >= 64 {
        return Err(StatusCode::TOO_MANY_REQUESTS);
    }
    let key = token();
    a.tickets.insert(
        key.clone(),
        Ticket {
            room: req.room,
            user: req.user,
            nickname: req.nickname,
            issued: Instant::now(),
        },
    );
    Ok(Json(json!({"ticket":key})))
}
async fn connect(
    State(state): State<Shared>,
    Path(key): Path<String>,
    ws: WebSocketUpgrade,
) -> Result<Response, StatusCode> {
    let t = state
        .lock()
        .unwrap()
        .tickets
        .remove(&key)
        .filter(|t| t.issued.elapsed() < Duration::from_secs(8))
        .ok_or(StatusCode::FORBIDDEN)?;
    Ok(ws
        .max_message_size(256)
        .max_frame_size(256)
        .on_upgrade(move |sock| session(sock, state, t)))
}
async fn session(mut sock: WebSocket, state: Shared, t: Ticket) {
    let id = {
        let mut a = state.lock().unwrap();
        let used: usize = a.rooms.values().map(|r| r.users.len()).sum();
        let total = a.total;
        let seats = a.seat_cap;
        if a.rooms
            .iter()
            .any(|(id, r)| id != &t.room && r.users.contains_key(&t.user))
        {
            return;
        }
        let Some(r) = a.rooms.get_mut(&t.room) else {
            return;
        };
        if let Some(s) = r.users.get_mut(&t.user) {
            if s.online {
                return;
            }
            s.online = true;
            s.id
        } else {
            if used >= total || r.users.len() >= seats {
                return;
            }
            let id = r.next;
            r.next += 1;
            r.world.join(id, t.nickname, false);
            r.users.insert(
                t.user.clone(),
                Seat {
                    id,
                    online: true,
                    seen: Instant::now(),
                },
            );
            id
        }
    };
    let mut last = HashMap::<u32, Body>::new();
    let mut timer = tokio::time::interval(Duration::from_millis(100));
    timer.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
    let mut budget = 8;
    loop {
        tokio::select! {
            biased;
            _=timer.tick()=>{
                budget=8;
                let frame={
                    let a=state.lock().unwrap();let Some(r)=a.rooms.get(&t.room) else{break};
                    let Some(c)=r.world.bodies.values().find(|b|b.owner==id) else{break};
                    let visible:HashMap<_,_>=r.world.bodies.values().filter(|b|(c.x-b.x).abs()<750. && (c.y-b.y).abs()<550.).map(|b|(b.id,*b)).collect();
                    let delta:Vec<_>=visible.values().filter(|b|last.get(&b.id)!=Some(*b)).collect();
                    let gone:Vec<_>=last.keys().filter(|k|!visible.contains_key(k)).collect();
                    let mut scores:Vec<_>=r.world.pilots.iter().map(|(k,p)|(*k,&p.nickname,p.score)).collect();
                    scores.sort_by_key(|row|std::cmp::Reverse(row.2));
                    let mut msg=json!({"me":id,"tick":r.world.tick,"end":DURATION,"delta":delta,"gone":gone,"scores":scores});
                    msg["members"]=json!(r.users.iter().map(|(uid,s)|(s.id,uid)).collect::<Vec<_>>());
                    if let Some(result)=&r.result {msg["result"]=result.clone();}
                    last=visible;msg.to_string()
                };
                if !matches!(tokio::time::timeout(Duration::from_secs(1),sock.send(Message::Text(frame.into()))).await,Ok(Ok(()))){break}
            }
            msg=sock.recv()=>{
                let Some(Ok(Message::Text(raw)))=msg else{break};
                if budget==0 {break} budget-=1;
                let Ok(cmd)=serde_json::from_str::<Input>(&raw) else{break};
                if let Some(r)=state.lock().unwrap().rooms.get_mut(&t.room){r.world.input(id,cmd.x,cmd.y,cmd.split,cmd.eject);}
            }
        }
    }
    if let Some(r) = state.lock().unwrap().rooms.get_mut(&t.room) {
        if let Some(s) = r.users.get_mut(&t.user) {
            s.online = false;
            s.seen = Instant::now();
        }
        r.world.input(id, 0., 0., false, false);
    }
}
fn maintain(a: &mut Arena) {
    a.tickets
        .retain(|_, t| t.issued.elapsed() < Duration::from_secs(8));
    a.rooms.retain(|room_id, r| {
        r.users.retain(|_, s| {
            if s.online || s.seen.elapsed() < Duration::from_secs(15) {
                true
            } else {
                r.world.pilots.remove(&s.id);
                r.world.bodies.retain(|_, b| b.owner != s.id);
                false
            }
        });
        if r.world.tick == DURATION {
            return r.empty.elapsed() < Duration::from_secs(3);
        }
        if r.users.values().any(|s| s.online) {
            r.empty = Instant::now();
            r.world.step();
                    if r.world.tick==DURATION {
                        let eligible:Vec<_>=r.users.iter().filter(|(_,seat)|seat.online).collect();
                        let best=eligible.iter().map(|(_,seat)|r.world.pilots[&seat.id].score).max().unwrap_or(0);
                        if eligible.len()>=2 && best>0 {
                            let mut rows:Vec<_>=eligible.into_iter().map(|(account,seat)|{
                                let points=r.world.pilots[&seat.id].score;
                                json!({"account_id":account.parse::<i64>().unwrap_or(0),"points":points,"won":points==best})
                            }).collect();
                            rows.sort_by_key(|row|row["account_id"].as_i64());
                            r.result=Some(json!({"event_id":room_id,"players":rows}));
                        }
                    }

        }
        r.empty.elapsed() < Duration::from_secs(60)
    });
}
#[tokio::main(flavor = "current_thread")]
async fn main() -> std::io::Result<()> {
    let socket = std::env::var("ARENA_SOCKET").expect("ARENA_SOCKET");
    let listener = tokio::net::UnixListener::bind(socket)?;
    let limit = |name, default, max| {
        std::env::var(name)
            .ok()
            .and_then(|v| v.parse::<usize>().ok())
            .unwrap_or(default)
            .min(max)
    };
    let state = Arc::new(Mutex::new(Arena {
        rooms: BTreeMap::new(),
        tickets: HashMap::new(),
        bots: limit("ARENA_BOTS", 3, 8) as u32,
        room_cap: limit("ARENA_ROOMS", 4, 8),
        seat_cap: limit("ARENA_SEATS", 20, 20),
        total: limit("ARENA_PLAYERS", 20, 64),
    }));
    let clock = state.clone();
    tokio::spawn(async move {
        let mut ticks = tokio::time::interval(Duration::from_millis(50));
        ticks.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
        loop {
            ticks.tick().await;
            maintain(&mut clock.lock().unwrap());
        }
    });
    let app = Router::new()
        .route("/rooms", get(rooms).post(create))
        .route("/ticket", post(issue))
        .route("/ws/{key}", get(connect))
        .with_state(state);
    axum::serve(listener, app).await
}
