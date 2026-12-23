export type EventHandlers<Events extends Record<string, unknown[]>> = { [K in keyof Events]?: (...args: Events[K]) => void };

export default class EventEmitter<Events extends Record<string, unknown[]> = {}> {
    private _handler: { [K in keyof Events]?: Function[] } = Object.create(null);

    constructor(private readonly _listenerErrors?: { [K in keyof Events]?: (error: unknown) => void }) { }

    addListener<K extends keyof Events>(keyName: K, handler: (...args: Events[K]) => void) {
        if (!this._handler[keyName]) this._handler[keyName] = [];

        this._handler[keyName].push(handler);
    }

    addListeners(handlers: EventHandlers<Events>): void {
        for (const keyName of Object.keys(handlers) as (keyof Events)[]) {
            const handler = handlers[keyName];
            if (handler) this.addListener(keyName, handler);
        }
    }

    removeListener<K extends keyof Events>(keyName: K, handler: (...args: Events[K]) => void) {
        if (!this._handler[keyName]) this._handler[keyName] = [];

        this._handler[keyName] = this._handler[keyName].filter(v => v != handler);
    }

    removeAllListeners<K extends keyof Events>(keyName?: K) {
        if (keyName) {
            this._handler[keyName] = undefined;
            return;
        }

        this._handler = Object.create(null);
    }

    emit<K extends keyof Events>(keyName: K, ...args: Events[K]) {
        const handlers = this._handler[keyName];
        if (!handlers) return;

        const onError = this._listenerErrors?.[keyName];
        for (const handler of [...handlers]) {
            if (!onError) {
                handler(...args);
                continue;
            }

            try {
                const result: unknown = handler(...args);
                if (result !== undefined) void Promise.resolve(result).catch(onError);
            } catch (error) {
                onError(error);
            }
        }
    }
}
