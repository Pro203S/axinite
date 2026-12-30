function combine(bits: readonly number[]): number;
function combine(bits: readonly bigint[], initial: bigint): bigint;
function combine(...args: [bits: readonly number[]] | [bits: readonly bigint[], initial: bigint]): number | bigint {
    if (args.length === 1) {
        const [bits] = args;
        return bits.reduce((acc, bit) => acc | bit, 0);
    }

    const [bits, initial] = args;
    return bits.reduce((acc, bit) => acc | bit, initial);
}

function includes(where: number, ...which: number[]): boolean {
    const bits = combine(which);
    return (where & bits) === bits;
}

const BitWise = { combine, includes } as const;

export default BitWise;
