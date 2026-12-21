export default class EventEmitter<Events extends Record<string, any[]> = {}> {
    private _handler: { [K in keyof Events]?: Function[] } = Object.create(null);

    addListener<K extends keyof Events>(keyName: K, handler: (...args: Events[K]) => void) {
        if (!this._handler[keyName]) this._handler[keyName] = [];

        this._handler[keyName].push(handler);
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

        for (const handler of [...handlers]) {
            handler(...args);
        }
    }
}
