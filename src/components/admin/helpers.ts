export const moveItem = <T,>(items: T[], index: number, direction: -1 | 1): T[] => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return items;

    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
};

export const errorMessage = (error: unknown): string => {
    if (typeof error === 'object' && error !== null && 'message' in error) return String((error as { message: unknown }).message);
    return 'The request failed. Check the connection log below.';
};

export const uniqueKey = (base: string, existing: Iterable<string>): string => {
    const taken = new Set(existing);
    if (!taken.has(base)) return base;

    let index = 2;
    while (taken.has(`${base}-${index}`)) index += 1;
    return `${base}-${index}`;
};
