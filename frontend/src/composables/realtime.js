import { reactive } from "vue"

const subscribed = reactive({})
const resubscribing = new WeakSet()

// Calls `callback(name)` when a document of `doctype` changes and returns a
// function that removes only this listener. Removing every "list_update"
// listener (socket.off without a handler) silently stops all other screens.
export function useListUpdate(socket, doctype, callback) {
	subscribe(socket, doctype)
	const handler = (data) => {
		if (data.doctype == doctype) {
			callback(data.name)
		}
	}
	socket.on("list_update", handler)
	return () => socket.off("list_update", handler)
}

function subscribe(socket, doctype) {
	resubscribeOnReconnect(socket)
	if (subscribed[doctype]) return

	socket.emit("doctype_subscribe", doctype)
	subscribed[doctype] = true
}

// The server forgets a socket's rooms when the connection drops, for example
// while a phone has the app in the background. Join them again on reconnect.
function resubscribeOnReconnect(socket) {
	if (resubscribing.has(socket)) return
	resubscribing.add(socket)
	socket.on("connect", () => {
		for (const doctype of Object.keys(subscribed)) {
			socket.emit("doctype_subscribe", doctype)
		}
	})
}
