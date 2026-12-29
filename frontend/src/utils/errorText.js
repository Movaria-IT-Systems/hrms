const plain = (value) =>
	(Array.isArray(value) ? value.flat().join(" ") : String(value ?? ""))
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim()

// The browser drops the login cookies when the session ends. The server then answers as to a guest.
const signedOut = () => {
	const user = document.cookie.match(/(?:^|; )user_id=([^;]*)/)?.[1]
	return !user || user === "Guest"
}

/** What the server answered, as one sentence. Its notes come first, the reason it stopped comes last. */
export function errorText(error, __) {
	// Without messages the answer never came from the DMS: no network, or a gateway error page.
	if (!error?.messages) return __("No connection to the DMS. Please try again.")
	if (["SessionExpired", "AuthenticationError"].includes(error.exc_type) || signedOut()) {
		return __("Your session has expired. Please sign in again.")
	}
	return plain(error.messages.at(-1)) || __("Something went wrong")
}
