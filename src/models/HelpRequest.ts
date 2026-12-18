import { Schema, model } from 'mongoose';

export const HELP_STATUSES = ['new', 'ready', 'manual', 'confirmed', 'rejected', 'duplicate', 'resolved'] as const;
export const HELP_NEEDS = ['rescue', 'medical', 'food', 'water', 'shelter', 'other'] as const;

// Suggestions from the rules and the AI. Only an admin's own fields decide anything.
const analysisSchema = new Schema(
    {
        state: { type: String, enum: ['ok', 'failed'] },
        error: String,
        model: String,
        script: String,
        keywords: [String],
        minimumUrgency: String,
        urgency: String,
        language: String,
        needs: [String],
        placeText: String,
        peopleCount: Number,
        summary: String,
        place: Schema.Types.Mixed,
        duplicates: [new Schema({ id: String, reason: String }, { _id: false })],
        instructionsRemoved: [String],
        analyzedAt: Date,
    },
    { _id: false },
);

const helpRequestSchema = new Schema(
    {
        message: { type: String, required: true, maxlength: 1000 },
        phone: { type: String }, // removed 30 days after the request is closed, or 90 days after it was sent if never closed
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
        analysis: { type: analysisSchema, required: false },
        status: { type: String, enum: HELP_STATUSES, default: 'new', index: true },
    },
    { timestamps: true },
);

export default model('HelpRequest', helpRequestSchema);