//src/registry/feature.registry.js


const featureRegistry = [
{
    productId: "69589df2e70228ef3c25f26a",
    productName: "MeetHub",
    features: [
      // --------------------
      // LIMITS
      // --------------------
      {
        featureSlug: "participant-limit",
        displayName: "Participants",
        featureType: "limit",
        unit: "participants",
        description: "Maximum number of participants per meeting",
        uiTemplate: "Up to {value} participants",
      },
      {
        featureSlug: "meeting-duration-limit",
        displayName: "Meeting Duration",
        featureType: "limit",
        unit: "hours",
        description: "Maximum meeting duration",
        uiTemplate: "Up to {value} hours per meeting",
      },
      {
        featureSlug: "storage-limit",
        displayName: "Recording Storage",
        featureType: "limit",
        unit: "GB",
        description: "Total storage for recordings and transcripts",
        uiTemplate: "Up to {value} GB storage",
      },

      // --------------------
      // CORE MEETING FEATURES
      // --------------------
      {
        featureSlug: "real-time-transcription",
        displayName: "Real-Time Transcription",
        featureType: "boolean",
        description: "Live audio-to-text transcription during meetings",
        uiTemplate: "Real-time transcription",
      },
      {
        featureSlug: "ai-summary",
        displayName: "AI Meeting Summary",
        featureType: "boolean",
        description: "AI-generated meeting summaries powered by Phi-3 Mini",
        uiTemplate: "AI meeting summary",
      },
      {
        featureSlug: "todo-generation",
        displayName: "Todo List Generation",
        featureType: "boolean",
        description: "AI-generated action items and todo lists",
        uiTemplate: "Auto-generated todo lists",
      },
      {
        featureSlug: "transcript-history",
        displayName: "Transcript History",
        featureType: "boolean",
        description: "Full meeting transcript with timestamps",
        uiTemplate: "Complete transcript history",
      },

      {
        featureSlug: "transcript-export",
        displayName: "Transcript Export",
        featureType: "boolean",
        description: "Export meeting transcripts",
        uiTemplate: "Transcript export",
      },
      {
        featureSlug: "summary-export",
        displayName: "Summary Export",
        featureType: "boolean",
        description: "Export AI-generated summaries",
        uiTemplate: "Summary export",
      },
    
    ],
  }
];

const FEATURE_REGISTRY = Object.fromEntries(
  featureRegistry.map((f) => [f.featureSlug, f])
);

export default FEATURE_REGISTRY;