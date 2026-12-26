export default class AxiniteError extends Error {
    public args: string[];

    constructor(message: string, ...args: string[]) {
        const details = args.filter(Boolean);
        super(details.length ? `${message} (${details.join(", ")})` : message);
        this.name = new.target.name;
        this.args = details;
    }
}
