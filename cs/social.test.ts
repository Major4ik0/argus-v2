import {test,expect} from "bun:test"
import {nickname,uniqueNick,chatText} from "./src/social"
test("player names",()=>{
 expect(nickname("Орёл")).toBe("Орёл")
 expect(uniqueNick("Nova",["nova","Nova_2"])).toBe("Nova_3")
 expect(uniqueNick("",[])).toBe("Player")
 expect(nickname('";test')).toBe("test")
})
test("room messages",()=>{
 expect(chatText(" Привет\nвсем! ")).toBe("Привет всем!")
 expect(chatText("x".repeat(200))).toHaveLength(160)
})
