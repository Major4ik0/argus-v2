export const embedded=typeof location!=="undefined"&&location.pathname.startsWith("/tavern/cs/")
export const zombiePage=typeof location!=="undefined"&&new URLSearchParams(location.search).get("game")==="zombi"
export const base=embedded?"/tavern/cs":""
export const wsBase=()=> (location.protocol==="https:"?"wss://":"ws://")+location.host+base
