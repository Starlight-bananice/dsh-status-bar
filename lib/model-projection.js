/**
 * `sessionModel` projection unit: the last model/provider that produced an
 * assistant message. The client snapshot's assistant nodes do not carry
 * provenance, so the bar reads this projection instead of walking nodes.
 */
import { z } from 'zod';
const sessionModelSchema = z.object({
    provider: z.string().nullable(),
    model: z.string().nullable(),
    updatedAt: z.number().nullable(),
}).strict();
export const sessionModelProjectionDefinition = {
    key: 'sessionModel',
    stateSchema: sessionModelSchema,
    init: () => ({ provider: null, model: null, updatedAt: null }),
    apply: (state, event) => {
        if (event.type !== 'assistant/message')
            return state;
        const source = event.data.message.source;
        if (source.kind !== 'model')
            return state;
        const { provider, model } = source;
        if (provider === state.provider && model === state.model)
            return state;
        return { provider, model, updatedAt: event.time };
    },
    // `summary: false` keeps the unit out of Session list summaries: only an
    // opened Session's full snapshot carries it, which is the only place the bar
    // reads it (DSH 0.3 drops a non-summary unit from the projection registry's
    // summary key set).
    wire: { viewSchema: sessionModelSchema, view: state => state, summary: false },
    stateVersion: 1,
};
//# sourceMappingURL=model-projection.js.map