import { Schema, model } from 'mongoose';

export const HELP_STATUSES = ['new', 'ready', 'manual', 'confirmed', 'rejected', 'duplicate', 'resolved'] as const;
export const HELP_NEEDS = ['rescue', 'medical', 'food', 'water', 'shelter', 'other'] as const;

const helpRequestSchema = new Schema(
    {
        message: { type: String, required: true, maxlength: 1000 },
        phone: { type: String }, // removed 30 days after the request is closed
        location: {
            type: new Schema({ lat: Number, lng: Number }, { _id: false }),
            required: false,
        },
        urgency: { type: String, enum: ['critical', 'moderate', 'low'], required: false },
        needs: [{ type: String, enum: HELP_NEEDS }],
        placeText: { type: String, maxlength: 200 },
        peopleCount: { type: Number, min: 1, max: 100000 },
        pin: {
            type: new Schema({ lat: Number, lng: Number }, { _id: false }),
            required: false,
        },
        disasterType: { type: String, enum: ['flood', 'earthquake', 'fire', 'cyclone', 'other'] },
        volunteersNeeded: { type: Number, min: 1, max: 1000 },
        publicSummary: { type: String, maxlength: 300 },
        missionId: { type: Schema.Types.ObjectId },
        closedAt: { type: Date },
        adminNote: { type: String, maxlength: 500 },
        status: { type: String, enum: HELP_STATUSES, default: 'new', index: true },
    },
    { timestamps: true },
);

export default model('HelpRequest', helpRequestSchema);