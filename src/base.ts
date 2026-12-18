export const embedded=typeof location!=="undefined"&&location.protocol!=="file:"&&location.pathname.startsWith("/tavern/cs/")
export const base=embedded?"/tavern/cs":""
export const wsBase=()=> (location.protocol==="https:"?"wss://":"ws://")+location.host+base
