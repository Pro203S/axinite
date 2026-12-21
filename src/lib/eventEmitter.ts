export default class EventEmitter<Events extends Record<string, any[]> = {}> {
    private _handler: { [K in keyof Events]?: Function[] } = {};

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

        this._handler = {};
    }

    emit<K extends keyof Events>(keyName: K, ...args: Events[K]) {
        if (!this._handler[keyName]) return;

        for (const handler of this._handler[keyName]) {
            handler(...args);
        }
    }
}