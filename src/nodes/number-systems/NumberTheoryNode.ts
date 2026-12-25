import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { NumberSystemsCategory } from '../../category';

function primeFactors(n: number): number[] {
    let val = Math.abs(Math.floor(n));
    if (val < 2) return [];
    const factors: number[] = [];
    while (val % 2 === 0) {
        factors.push(2);
        val /= 2;
    }
    for (let d = 3; d * d <= val; d += 2) {
        while (val % d === 0) {
            factors.push(d);
            val /= d;
        }
    }
    if (val > 1) factors.push(val);
    return factors;
}

function allDivisors(n: number): number[] {
    const val = Math.abs(Math.floor(n));
    if (val < 1) return [];
    const small: number[] = [];
    const large: number[] = [];
    for (let d = 1; d * d <= val; d++) {
        if (val % d === 0) {
            small.push(d);
            if (d !== val / d) large.push(val / d);
        }
    }
    return [...small, ...large.reverse()];
}

function modPow(base: number, exp: number, mod: number): number {
    if (mod <= 0) throw new Error('Modulus must be positive.');
    let b = ((Math.floor(base) % mod) + mod) % mod;
    let e = Math.floor(exp);
    if (e < 0) throw new Error('Exponent must be non-negative.');
    let res = 1 % mod;
    while (e > 0) {
        if (e % 2 === 1) res = (res * b) % mod;
        b = (b * b) % mod;
        e = Math.floor(e / 2);
    }
    return res;
}

export class NumberTheoryNode extends BaseNode {
    readonly typeId = 'math-number-theory';
    readonly displayName = 'Number Theory';
    readonly description = 'Computes GCD, LCM, primality, prime factorization, divisors, or modular exponentiation.';
    readonly category = NumberSystemsCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'A', acceptsType: 'core:number' },
        { name: 'B', acceptsType: 'core:number' },
        { name: 'Mod', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Result', outputType: 'core:number' },
        { name: 'List', outputType: 'core:number-array' },
        { name: 'Boolean', outputType: 'core:boolean' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'operation',
            label: 'Operation',
            type: 'select',
            options: [
                { label: 'GCD(A, B)', value: 'GCD' },
                { label: 'LCM(A, B)', value: 'LCM' },
                { label: 'Is Prime (A)', value: 'Is Prime' },
                { label: 'Prime Factors (A)', value: 'Prime Factors' },
                { label: 'Divisors (A)', value: 'Divisors' },
                { label: 'Mod Pow (A^B mod M)', value: 'Mod Pow' },
            ],
            defaultValue: 'GCD',
            isPrimary: true,
        },
        { name: 'a', label: 'A', type: 'number', defaultValue: 12, step: 1 },
        { name: 'b', label: 'B', type: 'number', defaultValue: 18, step: 1 },
        { name: 'mod', label: 'Modulus', type: 'number', defaultValue: 1000000007, step: 1 },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const op = String(properties['operation'] || 'GCD');
        const a = Math.floor(typeof inputs['A'] === 'number' ? inputs['A'] : Number(properties['a'] ?? 12));
        const b = Math.floor(typeof inputs['B'] === 'number' ? inputs['B'] : Number(properties['b'] ?? 18));
        const mod = Math.floor(typeof inputs['Mod'] === 'number' ? inputs['Mod'] : Number(properties['mod'] ?? 1000000007));

        switch (op) {
            case 'GCD': {
                const g = Number(math.gcd(a, b));
                return { Result: g, List: [g], Boolean: g === 1 };
            }
            case 'LCM': {
                const l = Number(math.lcm(a, b));
                return { Result: l, List: [l], Boolean: l > 0 };
            }
            case 'Is Prime': {
                const prime = a > 1 && Boolean(math.isPrime(a));
                return { Result: prime ? 1 : 0, List: [], Boolean: prime };
            }
            case 'Prime Factors': {
                const f = primeFactors(a);
                return { Result: f.length, List: f, Boolean: f.length === 1 };
            }
            case 'Divisors': {
                const d = allDivisors(a);
                return { Result: d.length, List: d, Boolean: d.length === 2 };
            }
            case 'Mod Pow': {
                const r = modPow(a, b, mod);
                return { Result: r, List: [r], Boolean: r !== 0 };
            }
            default:
                throw new Error(`Unknown number theory operation: ${op}`);
        }
    }
}
