import { Schema, model } from 'mongoose';

export const HELP_STATUSES = ['new', 'ready', 'manual', 'confirmed', 'rejected', 'duplicate', 'resolved'] as const;

const helpRequestSchema = new Schema(
    {
        message: { type: String, required: true, maxlength: 1000 },
        phone: { type: String, required: true },
        location: {
            type: new Schema({ lat: Number, lng: Number }, { _id: false }),
            required: false,
        },
        status: { type: String, enum: HELP_STATUSES, default: 'new', index: true },
    },
    { timestamps: true },
);

export default model('HelpRequest', helpRequestSchema);