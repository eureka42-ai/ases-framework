/**
 * The command name shown to people in help, usage and remediation messages.
 * @eureka42/ases-cli installs `ases`; @eureka42/framework wraps it as `eureka42-framework` and sets ASES_CLI_NAME,
 * so a message never tells someone to run a command they do not have (or, worse, a different `ases`).
 */
export const CLI_NAME: string = process.env["ASES_CLI_NAME"]?.trim() || "ases";
