import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import * as math from 'mathjs';
import { SequencesCategory } from '../../category';
import { tableFromColumns } from '../../utils/dataframe';
import { toNumericArray } from '../../utils/matrix';

export class FftNode extends BaseNode {
    readonly typeId = 'math-fft';
    readonly displayName = 'FFT / IFFT';
    readonly description = 'Computes forward FFT or inverse IFFT with magnitude, phase, frequencies, and a dataframe.';
    readonly category = SequencesCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Real', acceptsType: 'core:number-array' },
        { name: 'Imag', acceptsType: 'core:number-array' },
        { name: 'Sample Rate', acceptsType: 'core:number' },
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Magnitude', outputType: 'core:number-array' },
        { name: 'Phase', outputType: 'core:number-array' },
        { name: 'Real', outputType: 'core:number-array' },
        { name: 'Imag', outputType: 'core:number-array' },
        { name: 'Frequencies', outputType: 'core:number-array' },
        { name: 'Dataframe', outputType: 'core:dataframe' },
    ];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'direction',
            label: 'Direction',
            type: 'select',
            options: [
                { label: 'Forward (FFT)', value: 'FFT' },
                { label: 'Inverse (IFFT)', value: 'IFFT' },
            ],
            defaultValue: 'FFT',
            isPrimary: true,
        },
        { name: 'sampleRate', label: 'Sample Rate (Hz)', type: 'number', defaultValue: 1, min: 1e-12 },
        { name: 'oneSided', label: 'One-Sided Spectrum (FFT)', type: 'boolean', defaultValue: true },
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        if (!inputs['Real']) {
            return { Magnitude: [], Phase: [], Real: [], Imag: [], Frequencies: [], Dataframe: null };
        }

        const realIn = toNumericArray(inputs['Real'], 'Real');
        if (realIn.length === 0) {
            return { Magnitude: [], Phase: [], Real: [], Imag: [], Frequencies: [], Dataframe: null };
        }

        const imagIn = inputs['Imag'] ? toNumericArray(inputs['Imag'], 'Imag') : new Array(realIn.length).fill(0);
        if (imagIn.length !== realIn.length) {
            throw new Error(`Imag length (${imagIn.length}) must match Real length (${realIn.length}).`);
        }

        const direction = String(properties['direction'] || 'FFT');
        const fs = Math.max(1e-12, typeof inputs['Sample Rate'] === 'number' ? inputs['Sample Rate'] : Number(properties['sampleRate'] ?? 1));
        const oneSided = direction === 'FFT' && properties['oneSided'] !== false;

        const complexInput = realIn.map((re, i) => math.complex(re, imagIn[i]));
        const transformed = direction === 'IFFT' ? (math.ifft(complexInput) as any[]) : (math.fft(complexInput) as any[]);

        const n = transformed.length;
        const limit = oneSided ? Math.floor(n / 2) + 1 : n;

        const outReal = new Array<number>(limit);
        const outImag = new Array<number>(limit);
        const outMag = new Array<number>(limit);
        const outPhase = new Array<number>(limit);
        const freqs = new Array<number>(limit);

        for (let k = 0; k < limit; k++) {
            const c = transformed[k];
            const re = typeof c === 'number' ? c : Number(c?.re ?? 0);
            const im = typeof c === 'number' ? 0 : Number(c?.im ?? 0);
            outReal[k] = re;
            outImag[k] = im;
            outMag[k] = Math.hypot(re, im);
            outPhase[k] = Math.atan2(im, re);
            freqs[k] = direction === 'FFT' ? (k * fs) / n : k / fs;
        }

        return {
            Magnitude: outMag,
            Phase: outPhase,
            Real: outReal,
            Imag: outImag,
            Frequencies: freqs,
            Dataframe: tableFromColumns(
                { frequency: freqs, magnitude: outMag, phase: outPhase },
                ['frequency', 'magnitude', 'phase']
            ),
        };
    }
}
