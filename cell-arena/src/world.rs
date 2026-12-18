use rand::{rngs::StdRng, Rng, SeedableRng};
use serde::Serialize;
use std::collections::{BTreeMap, HashMap};

pub const EDGE: f32 = 3600.;
pub const DURATION: u32 = 20 * 180;
const GRID: f32 = 128.;
#[derive(Clone, Copy, Serialize, PartialEq, Debug)]
pub struct Body {
    pub id: u32,
    pub owner: u32,
    pub x: f32,
    pub y: f32,
    pub mass: u32,
    #[serde(skip)]
    merge_at: u32,
}
impl Body {
    fn radius(self) -> f32 {
        3. * (self.mass as f32).sqrt()
    }
    fn distance(self, other: Self) -> f32 {
        (self.x - other.x).hypot(self.y - other.y)
    }
}
#[derive(Default)]
pub struct Pilot {
    pub nickname: String,
    pub bot: bool,
    pub score: u32,
    dx: f32,
    dy: f32,
    split: bool,
    eject: bool,
}
pub struct World {
    pub tick: u32,
    pub pilots: BTreeMap<u32, Pilot>,
    pub bodies: BTreeMap<u32, Body>,
    next: u32,
    rng: StdRng,
}
impl World {
    pub fn new(seed: u64) -> Self {
        let mut world = Self {
            tick: 0,
            pilots: BTreeMap::new(),
            bodies: BTreeMap::new(),
            next: 1,
            rng: StdRng::seed_from_u64(seed),
        };
        for _ in 0..420 {
            world.spawn(0, 3);
        }
        world
    }
    fn insert(&mut self, owner: u32, mass: u32, x: f32, y: f32) {
        let id = self.next;
        self.next += 1;
        self.bodies.insert(
            id,
            Body {
                id,
                owner,
                mass,
                x: x.clamp(0., EDGE),
                y: y.clamp(0., EDGE),
                merge_at: self.tick + 160,
            },
        );
    }
    fn spawn(&mut self, owner: u32, mass: u32) {
        let (x, y) = (self.rng.gen_range(0.0..EDGE), self.rng.gen_range(0.0..EDGE));
        self.insert(owner, mass, x, y);
    }
    pub fn join(&mut self, id: u32, nickname: String, bot: bool) {
        if self.pilots.contains_key(&id) {
            return;
        }
        self.pilots.insert(
            id,
            Pilot {
                nickname,
                bot,
                ..Default::default()
            },
        );
        self.spawn(id, 45);
    }
    pub fn input(&mut self, id: u32, x: f32, y: f32, split: bool, eject: bool) {
        if !x.is_finite() || !y.is_finite() || x.abs() > 1. || y.abs() > 1. {
            return;
        }
        if let Some(p) = self.pilots.get_mut(&id) {
            let norm = x.hypot(y).max(1.);
            p.dx = x / norm;
            p.dy = y / norm;
            p.split |= split;
            p.eject |= eject;
        }
    }
    pub fn step(&mut self) {
        if self.tick >= DURATION {
            return;
        }
        self.tick += 1;
        let mut spawns = Vec::new();
        let mut counts = HashMap::new();
        for b in self.bodies.values() {
            *counts.entry(b.owner).or_insert(0usize) += 1;
        }
        for (&owner, p) in &mut self.pilots {
            if p.bot && self.tick % 16 == 1 {
                if let Some(cell) = self.bodies.values().find(|b| b.owner == owner) {
                    if let Some(food) = self
                        .bodies
                        .values()
                        .filter(|b| b.owner == 0)
                        .min_by(|a, b| cell.distance(**a).total_cmp(&cell.distance(**b)))
                    {
                        let d = cell.distance(*food).max(1.);
                        p.dx = (food.x - cell.x) / d;
                        p.dy = (food.y - cell.y) / d;
                    }
                }
            }
            let anchor = self.bodies.values().find(|b| b.owner == owner).copied();
            for b in self.bodies.values_mut().filter(|b| b.owner == owner) {
                if let Some(first) = anchor {
                    if first.id != b.id && self.tick >= b.merge_at.max(first.merge_at) {
                        let distance = b.distance(first).max(1.);
                        let fraction = (4. / distance).min(1.);
                        b.x += (first.x - b.x) * fraction;
                        b.y += (first.y - b.y) * fraction;
                    }
                }
                let speed = 12. / (b.mass as f32 / 45.).max(1.).powf(0.22);
                b.x = (b.x + p.dx * speed).clamp(0., EDGE);
                b.y = (b.y + p.dy * speed).clamp(0., EDGE);
                if p.split && b.mass >= 30 && counts[&owner] < 8 {
                    let part = b.mass / 2;
                    b.mass -= part;
                    b.merge_at = self.tick + 160;
                    spawns.push((
                        owner,
                        part,
                        b.x + p.dx * (b.radius() + 8.),
                        b.y + p.dy * (b.radius() + 8.),
                    ));
                    *counts.get_mut(&owner).unwrap() += 1;
                }
                if p.eject
                    && self.tick % 4 == 0
                    && b.mass >= 22
                    && counts.get(&0).copied().unwrap_or(0) + spawns.len() < 640
                {
                    b.mass -= 5;
                    spawns.push((
                        0,
                        5,
                        b.x + p.dx * (b.radius() + 20.),
                        b.y + p.dy * (b.radius() + 20.),
                    ));
                }
            }
            p.split = false;
            if self.tick % 4 == 0 {
                p.eject = false;
            }
        }
        for (owner, mass, x, y) in spawns {
            self.insert(owner, mass, x, y);
        }
        let mut grid: HashMap<(i32, i32), Vec<u32>> = HashMap::new();
        for b in self.bodies.values() {
            grid.entry(((b.x / GRID) as i32, (b.y / GRID) as i32))
                .or_default()
                .push(b.id);
        }
        let cells: Vec<_> = self
            .bodies
            .values()
            .filter(|b| b.owner != 0)
            .copied()
            .collect();
        for b in cells {
            if !self.bodies.contains_key(&b.id) {
                continue;
            }
            let radius = b.radius();
            for ix in ((b.x - radius) / GRID) as i32..=((b.x + radius) / GRID) as i32 {
                for iy in ((b.y - radius) / GRID) as i32..=((b.y + radius) / GRID) as i32 {
                    for id in grid.get(&(ix, iy)).into_iter().flatten() {
                        let Some(&v) = self.bodies.get(id) else {
                            continue;
                        };
                        if b.id == v.id || b.distance(v) > radius {
                            continue;
                        }
                        if b.owner == v.owner {
                            if b.merge_at.max(v.merge_at) > self.tick || b.id > v.id {
                                continue;
                            }
                        } else if v.owner != 0 && b.mass as f32 <= v.mass as f32 * 1.25 {
                            continue;
                        }
                        self.bodies.remove(id);
                        self.bodies.get_mut(&b.id).unwrap().mass += v.mass;
                        if v.owner != 0 && v.owner != b.owner && !self.pilots[&v.owner].bot {
                            self.pilots.get_mut(&b.owner).unwrap().score += 1;
                        }
                    }
                }
            }
        }
        if self.tick % 4 == 0 && self.bodies.values().filter(|b| b.owner == 0).count() < 420 {
            self.spawn(0, 3);
        }
        for id in self.pilots.keys().copied().collect::<Vec<_>>() {
            if !self.bodies.values().any(|b| b.owner == id) {
                self.spawn(id, 45);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rate_independent() {
        let mut a = World::new(1);
        let mut b = World::new(1);
        for w in [&mut a, &mut b] {
            w.join(1, "Игрок".into(), false);
        }
        for _ in 0..20 {
            for _ in 0..50 {
                a.input(1, 1., 0., false, false);
            }
            b.input(1, 1., 0., false, false);
            a.step();
            b.step();
        }
        assert_eq!(a.bodies, b.bodies);
    }
    #[test]
    fn division_and_merge_conserve_mass() {
        let mut w = World::new(1);
        w.join(1, "Игрок".into(), false);
        w.bodies.retain(|_, b| b.owner == 1);
        w.input(1, 0., 0., true, false);
        w.step();
        assert_eq!(w.bodies.len(), 2);
        for _ in 0..160 {
            w.step();
        }
        let cells: Vec<_> = w.bodies.values().filter(|b| b.owner == 1).collect();
        assert_eq!(cells.len(), 1);
        assert_eq!(cells[0].mass, 45);
    }
}
