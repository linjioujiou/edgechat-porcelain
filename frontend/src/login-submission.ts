type FormValueReader = Pick<FormData, "get">;

export function readLoginSubmission(submitted: FormValueReader) {
	const hasRememberField = submitted.get("rememberMePresent") === "1";
	const rememberMe = hasRememberField
		? submitted.get("rememberMe") === "1" || submitted.get("rememberMe") === "on"
		: true;
	return {
		serverOrigin: String(submitted.get("serverOrigin") || "").trim(),
		credentials: {
			username: String(submitted.get("username") || "").trim(),
			password: String(submitted.get("password") || ""),
			...(hasRememberField ? { rememberMe } : {}),
		},
	};
}
