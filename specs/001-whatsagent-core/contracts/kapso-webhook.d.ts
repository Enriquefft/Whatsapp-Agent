/**
 * Kapso Webhook Event Types
 * Contract for incoming WhatsApp webhook events via Kapso
 */
import { z } from "zod";
export declare const WebhookMetadataSchema: z.ZodObject<{
    display_phone_number: z.ZodString;
    phone_number_id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    display_phone_number: string;
    phone_number_id: string;
}, {
    display_phone_number: string;
    phone_number_id: string;
}>;
export declare const WebhookContactSchema: z.ZodObject<{
    wa_id: z.ZodString;
    profile: z.ZodObject<{
        name: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
    }, {
        name: string;
    }>;
}, "strip", z.ZodTypeAny, {
    wa_id: string;
    profile: {
        name: string;
    };
}, {
    wa_id: string;
    profile: {
        name: string;
    };
}>;
export declare const TextMessageSchema: z.ZodObject<{
    type: z.ZodLiteral<"text">;
    text: z.ZodObject<{
        body: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        body: string;
    }, {
        body: string;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "text";
    text: {
        body: string;
    };
}, {
    type: "text";
    text: {
        body: string;
    };
}>;
export declare const ImageMessageSchema: z.ZodObject<{
    type: z.ZodLiteral<"image">;
    image: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        caption: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "image";
    image: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}, {
    type: "image";
    image: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}>;
export declare const VideoMessageSchema: z.ZodObject<{
    type: z.ZodLiteral<"video">;
    video: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        caption: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "video";
    video: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}, {
    type: "video";
    video: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}>;
export declare const AudioMessageSchema: z.ZodObject<{
    type: z.ZodLiteral<"audio">;
    audio: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        voice: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "audio";
    audio: {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    };
}, {
    type: "audio";
    audio: {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    };
}>;
export declare const DocumentMessageSchema: z.ZodObject<{
    type: z.ZodLiteral<"document">;
    document: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        filename: z.ZodOptional<z.ZodString>;
        caption: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "document";
    document: {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    };
}, {
    type: "document";
    document: {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    };
}>;
export declare const StickerMessageSchema: z.ZodObject<{
    type: z.ZodLiteral<"sticker">;
    sticker: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        animated: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "sticker";
    sticker: {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    };
}, {
    type: "sticker";
    sticker: {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    };
}>;
export declare const LocationMessageSchema: z.ZodObject<{
    type: z.ZodLiteral<"location">;
    location: z.ZodObject<{
        latitude: z.ZodNumber;
        longitude: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
        address: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    }, {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "location";
    location: {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    };
}, {
    type: "location";
    location: {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    };
}>;
export declare const ContactsMessageSchema: z.ZodObject<{
    type: z.ZodLiteral<"contacts">;
    contacts: z.ZodArray<z.ZodObject<{
        name: z.ZodObject<{
            formatted_name: z.ZodString;
            first_name: z.ZodOptional<z.ZodString>;
            last_name: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        }, {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        }>;
        phones: z.ZodOptional<z.ZodArray<z.ZodObject<{
            phone: z.ZodString;
            type: z.ZodOptional<z.ZodString>;
            wa_id: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }, {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }>, "many">>;
        emails: z.ZodOptional<z.ZodArray<z.ZodObject<{
            email: z.ZodString;
            type: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            email: string;
            type?: string | undefined;
        }, {
            email: string;
            type?: string | undefined;
        }>, "many">>;
    }, "strip", z.ZodTypeAny, {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }, {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    type: "contacts";
    contacts: {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }[];
}, {
    type: "contacts";
    contacts: {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }[];
}>;
export declare const InteractiveButtonReplySchema: z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"button_reply">;
        button_reply: z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
        }, {
            id: string;
            title: string;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    }, {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    };
}>;
export declare const InteractiveListReplySchema: z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"list_reply">;
        list_reply: z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
            description?: string | undefined;
        }, {
            id: string;
            title: string;
            description?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    }, {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    };
}>;
export declare const InteractiveFlowReplySchema: z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"nfm_reply">;
        nfm_reply: z.ZodObject<{
            response_json: z.ZodString;
            body: z.ZodOptional<z.ZodString>;
            name: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        }, {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    }, {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    };
}>;
export declare const InteractiveMessageSchema: z.ZodUnion<[z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"button_reply">;
        button_reply: z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
        }, {
            id: string;
            title: string;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    }, {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"list_reply">;
        list_reply: z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
            description?: string | undefined;
        }, {
            id: string;
            title: string;
            description?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    }, {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"nfm_reply">;
        nfm_reply: z.ZodObject<{
            response_json: z.ZodString;
            body: z.ZodOptional<z.ZodString>;
            name: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        }, {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    }, {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    };
}>]>;
export declare const MessageContentSchema: z.ZodUnion<[z.ZodObject<{
    type: z.ZodLiteral<"text">;
    text: z.ZodObject<{
        body: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        body: string;
    }, {
        body: string;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "text";
    text: {
        body: string;
    };
}, {
    type: "text";
    text: {
        body: string;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"image">;
    image: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        caption: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "image";
    image: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}, {
    type: "image";
    image: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"video">;
    video: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        caption: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "video";
    video: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}, {
    type: "video";
    video: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"audio">;
    audio: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        voice: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "audio";
    audio: {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    };
}, {
    type: "audio";
    audio: {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"document">;
    document: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        filename: z.ZodOptional<z.ZodString>;
        caption: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "document";
    document: {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    };
}, {
    type: "document";
    document: {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"sticker">;
    sticker: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        animated: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "sticker";
    sticker: {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    };
}, {
    type: "sticker";
    sticker: {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"location">;
    location: z.ZodObject<{
        latitude: z.ZodNumber;
        longitude: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
        address: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    }, {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "location";
    location: {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    };
}, {
    type: "location";
    location: {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"contacts">;
    contacts: z.ZodArray<z.ZodObject<{
        name: z.ZodObject<{
            formatted_name: z.ZodString;
            first_name: z.ZodOptional<z.ZodString>;
            last_name: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        }, {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        }>;
        phones: z.ZodOptional<z.ZodArray<z.ZodObject<{
            phone: z.ZodString;
            type: z.ZodOptional<z.ZodString>;
            wa_id: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }, {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }>, "many">>;
        emails: z.ZodOptional<z.ZodArray<z.ZodObject<{
            email: z.ZodString;
            type: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            email: string;
            type?: string | undefined;
        }, {
            email: string;
            type?: string | undefined;
        }>, "many">>;
    }, "strip", z.ZodTypeAny, {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }, {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    type: "contacts";
    contacts: {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }[];
}, {
    type: "contacts";
    contacts: {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }[];
}>, z.ZodUnion<[z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"button_reply">;
        button_reply: z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
        }, {
            id: string;
            title: string;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    }, {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"list_reply">;
        list_reply: z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
            description?: string | undefined;
        }, {
            id: string;
            title: string;
            description?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    }, {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"nfm_reply">;
        nfm_reply: z.ZodObject<{
            response_json: z.ZodString;
            body: z.ZodOptional<z.ZodString>;
            name: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        }, {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    }, {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    };
}>]>]>;
export declare const IncomingMessageSchema: z.ZodIntersection<z.ZodObject<{
    id: z.ZodString;
    from: z.ZodString;
    timestamp: z.ZodString;
    context: z.ZodOptional<z.ZodObject<{
        from: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        from: string;
    }, {
        id: string;
        from: string;
    }>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    timestamp: string;
    from: string;
    context?: {
        id: string;
        from: string;
    } | undefined;
}, {
    id: string;
    timestamp: string;
    from: string;
    context?: {
        id: string;
        from: string;
    } | undefined;
}>, z.ZodUnion<[z.ZodObject<{
    type: z.ZodLiteral<"text">;
    text: z.ZodObject<{
        body: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        body: string;
    }, {
        body: string;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "text";
    text: {
        body: string;
    };
}, {
    type: "text";
    text: {
        body: string;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"image">;
    image: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        caption: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "image";
    image: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}, {
    type: "image";
    image: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"video">;
    video: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        caption: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "video";
    video: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}, {
    type: "video";
    video: {
        id: string;
        mime_type: string;
        sha256: string;
        caption?: string | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"audio">;
    audio: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        voice: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "audio";
    audio: {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    };
}, {
    type: "audio";
    audio: {
        id: string;
        mime_type: string;
        sha256: string;
        voice?: boolean | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"document">;
    document: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        filename: z.ZodOptional<z.ZodString>;
        caption: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "document";
    document: {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    };
}, {
    type: "document";
    document: {
        id: string;
        mime_type: string;
        sha256: string;
        filename?: string | undefined;
        caption?: string | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"sticker">;
    sticker: z.ZodObject<{
        id: z.ZodString;
        mime_type: z.ZodString;
        sha256: z.ZodString;
        animated: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    }, {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "sticker";
    sticker: {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    };
}, {
    type: "sticker";
    sticker: {
        id: string;
        mime_type: string;
        sha256: string;
        animated?: boolean | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"location">;
    location: z.ZodObject<{
        latitude: z.ZodNumber;
        longitude: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
        address: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    }, {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "location";
    location: {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    };
}, {
    type: "location";
    location: {
        latitude: number;
        longitude: number;
        address?: string | undefined;
        name?: string | undefined;
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"contacts">;
    contacts: z.ZodArray<z.ZodObject<{
        name: z.ZodObject<{
            formatted_name: z.ZodString;
            first_name: z.ZodOptional<z.ZodString>;
            last_name: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        }, {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        }>;
        phones: z.ZodOptional<z.ZodArray<z.ZodObject<{
            phone: z.ZodString;
            type: z.ZodOptional<z.ZodString>;
            wa_id: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }, {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }>, "many">>;
        emails: z.ZodOptional<z.ZodArray<z.ZodObject<{
            email: z.ZodString;
            type: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            email: string;
            type?: string | undefined;
        }, {
            email: string;
            type?: string | undefined;
        }>, "many">>;
    }, "strip", z.ZodTypeAny, {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }, {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    type: "contacts";
    contacts: {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }[];
}, {
    type: "contacts";
    contacts: {
        name: {
            formatted_name: string;
            first_name?: string | undefined;
            last_name?: string | undefined;
        };
        phones?: {
            phone: string;
            type?: string | undefined;
            wa_id?: string | undefined;
        }[] | undefined;
        emails?: {
            email: string;
            type?: string | undefined;
        }[] | undefined;
    }[];
}>, z.ZodUnion<[z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"button_reply">;
        button_reply: z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
        }, {
            id: string;
            title: string;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    }, {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "button_reply";
        button_reply: {
            id: string;
            title: string;
        };
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"list_reply">;
        list_reply: z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
            description?: string | undefined;
        }, {
            id: string;
            title: string;
            description?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    }, {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "list_reply";
        list_reply: {
            id: string;
            title: string;
            description?: string | undefined;
        };
    };
}>, z.ZodObject<{
    type: z.ZodLiteral<"interactive">;
    interactive: z.ZodObject<{
        type: z.ZodLiteral<"nfm_reply">;
        nfm_reply: z.ZodObject<{
            response_json: z.ZodString;
            body: z.ZodOptional<z.ZodString>;
            name: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        }, {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    }, {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    }>;
}, "strip", z.ZodTypeAny, {
    type: "interactive";
    interactive: {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    };
}, {
    type: "interactive";
    interactive: {
        type: "nfm_reply";
        nfm_reply: {
            response_json: string;
            name?: string | undefined;
            body?: string | undefined;
        };
    };
}>]>]>>;
export type IncomingMessage = z.infer<typeof IncomingMessageSchema>;
export declare const MessageStatusSchema: z.ZodObject<{
    id: z.ZodString;
    status: z.ZodEnum<["sent", "delivered", "read", "failed"]>;
    timestamp: z.ZodString;
    recipient_id: z.ZodString;
    conversation: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        origin: z.ZodObject<{
            type: z.ZodEnum<["user_initiated", "business_initiated", "referral_conversion"]>;
        }, "strip", z.ZodTypeAny, {
            type: "user_initiated" | "business_initiated" | "referral_conversion";
        }, {
            type: "user_initiated" | "business_initiated" | "referral_conversion";
        }>;
        expiration_timestamp: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        origin: {
            type: "user_initiated" | "business_initiated" | "referral_conversion";
        };
        expiration_timestamp?: string | undefined;
    }, {
        id: string;
        origin: {
            type: "user_initiated" | "business_initiated" | "referral_conversion";
        };
        expiration_timestamp?: string | undefined;
    }>>;
    pricing: z.ZodOptional<z.ZodObject<{
        billable: z.ZodBoolean;
        pricing_model: z.ZodString;
        category: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        billable: boolean;
        pricing_model: string;
        category: string;
    }, {
        billable: boolean;
        pricing_model: string;
        category: string;
    }>>;
    errors: z.ZodOptional<z.ZodArray<z.ZodObject<{
        code: z.ZodNumber;
        title: z.ZodString;
        message: z.ZodOptional<z.ZodString>;
        error_data: z.ZodOptional<z.ZodObject<{
            details: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            details: string;
        }, {
            details: string;
        }>>;
    }, "strip", z.ZodTypeAny, {
        code: number;
        title: string;
        message?: string | undefined;
        error_data?: {
            details: string;
        } | undefined;
    }, {
        code: number;
        title: string;
        message?: string | undefined;
        error_data?: {
            details: string;
        } | undefined;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    status: "sent" | "delivered" | "read" | "failed";
    id: string;
    timestamp: string;
    recipient_id: string;
    conversation?: {
        id: string;
        origin: {
            type: "user_initiated" | "business_initiated" | "referral_conversion";
        };
        expiration_timestamp?: string | undefined;
    } | undefined;
    pricing?: {
        billable: boolean;
        pricing_model: string;
        category: string;
    } | undefined;
    errors?: {
        code: number;
        title: string;
        message?: string | undefined;
        error_data?: {
            details: string;
        } | undefined;
    }[] | undefined;
}, {
    status: "sent" | "delivered" | "read" | "failed";
    id: string;
    timestamp: string;
    recipient_id: string;
    conversation?: {
        id: string;
        origin: {
            type: "user_initiated" | "business_initiated" | "referral_conversion";
        };
        expiration_timestamp?: string | undefined;
    } | undefined;
    pricing?: {
        billable: boolean;
        pricing_model: string;
        category: string;
    } | undefined;
    errors?: {
        code: number;
        title: string;
        message?: string | undefined;
        error_data?: {
            details: string;
        } | undefined;
    }[] | undefined;
}>;
export type MessageStatus = z.infer<typeof MessageStatusSchema>;
export declare const IncomingCallSchema: z.ZodObject<{
    id: z.ZodString;
    from: z.ZodString;
    timestamp: z.ZodString;
    type: z.ZodLiteral<"voice">;
    call: z.ZodObject<{
        call_id: z.ZodString;
        status: z.ZodEnum<["ringing", "connected", "ended"]>;
        direction: z.ZodEnum<["inbound", "outbound"]>;
        duration: z.ZodOptional<z.ZodNumber>;
        end_reason: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        status: "ringing" | "connected" | "ended";
        call_id: string;
        direction: "inbound" | "outbound";
        duration?: number | undefined;
        end_reason?: string | undefined;
    }, {
        status: "ringing" | "connected" | "ended";
        call_id: string;
        direction: "inbound" | "outbound";
        duration?: number | undefined;
        end_reason?: string | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    type: "voice";
    id: string;
    timestamp: string;
    call: {
        status: "ringing" | "connected" | "ended";
        call_id: string;
        direction: "inbound" | "outbound";
        duration?: number | undefined;
        end_reason?: string | undefined;
    };
    from: string;
}, {
    type: "voice";
    id: string;
    timestamp: string;
    call: {
        status: "ringing" | "connected" | "ended";
        call_id: string;
        direction: "inbound" | "outbound";
        duration?: number | undefined;
        end_reason?: string | undefined;
    };
    from: string;
}>;
export type IncomingCall = z.infer<typeof IncomingCallSchema>;
export declare const WebhookValueSchema: z.ZodObject<{
    messaging_product: z.ZodLiteral<"whatsapp">;
    metadata: z.ZodObject<{
        display_phone_number: z.ZodString;
        phone_number_id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        display_phone_number: string;
        phone_number_id: string;
    }, {
        display_phone_number: string;
        phone_number_id: string;
    }>;
    contacts: z.ZodOptional<z.ZodArray<z.ZodObject<{
        wa_id: z.ZodString;
        profile: z.ZodObject<{
            name: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            name: string;
        }, {
            name: string;
        }>;
    }, "strip", z.ZodTypeAny, {
        wa_id: string;
        profile: {
            name: string;
        };
    }, {
        wa_id: string;
        profile: {
            name: string;
        };
    }>, "many">>;
    messages: z.ZodOptional<z.ZodArray<z.ZodIntersection<z.ZodObject<{
        id: z.ZodString;
        from: z.ZodString;
        timestamp: z.ZodString;
        context: z.ZodOptional<z.ZodObject<{
            from: z.ZodString;
            id: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            from: string;
        }, {
            id: string;
            from: string;
        }>>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        timestamp: string;
        from: string;
        context?: {
            id: string;
            from: string;
        } | undefined;
    }, {
        id: string;
        timestamp: string;
        from: string;
        context?: {
            id: string;
            from: string;
        } | undefined;
    }>, z.ZodUnion<[z.ZodObject<{
        type: z.ZodLiteral<"text">;
        text: z.ZodObject<{
            body: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            body: string;
        }, {
            body: string;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "text";
        text: {
            body: string;
        };
    }, {
        type: "text";
        text: {
            body: string;
        };
    }>, z.ZodObject<{
        type: z.ZodLiteral<"image">;
        image: z.ZodObject<{
            id: z.ZodString;
            mime_type: z.ZodString;
            sha256: z.ZodString;
            caption: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        }, {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "image";
        image: {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        };
    }, {
        type: "image";
        image: {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        };
    }>, z.ZodObject<{
        type: z.ZodLiteral<"video">;
        video: z.ZodObject<{
            id: z.ZodString;
            mime_type: z.ZodString;
            sha256: z.ZodString;
            caption: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        }, {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "video";
        video: {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        };
    }, {
        type: "video";
        video: {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        };
    }>, z.ZodObject<{
        type: z.ZodLiteral<"audio">;
        audio: z.ZodObject<{
            id: z.ZodString;
            mime_type: z.ZodString;
            sha256: z.ZodString;
            voice: z.ZodOptional<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            mime_type: string;
            sha256: string;
            voice?: boolean | undefined;
        }, {
            id: string;
            mime_type: string;
            sha256: string;
            voice?: boolean | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "audio";
        audio: {
            id: string;
            mime_type: string;
            sha256: string;
            voice?: boolean | undefined;
        };
    }, {
        type: "audio";
        audio: {
            id: string;
            mime_type: string;
            sha256: string;
            voice?: boolean | undefined;
        };
    }>, z.ZodObject<{
        type: z.ZodLiteral<"document">;
        document: z.ZodObject<{
            id: z.ZodString;
            mime_type: z.ZodString;
            sha256: z.ZodString;
            filename: z.ZodOptional<z.ZodString>;
            caption: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            mime_type: string;
            sha256: string;
            filename?: string | undefined;
            caption?: string | undefined;
        }, {
            id: string;
            mime_type: string;
            sha256: string;
            filename?: string | undefined;
            caption?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "document";
        document: {
            id: string;
            mime_type: string;
            sha256: string;
            filename?: string | undefined;
            caption?: string | undefined;
        };
    }, {
        type: "document";
        document: {
            id: string;
            mime_type: string;
            sha256: string;
            filename?: string | undefined;
            caption?: string | undefined;
        };
    }>, z.ZodObject<{
        type: z.ZodLiteral<"sticker">;
        sticker: z.ZodObject<{
            id: z.ZodString;
            mime_type: z.ZodString;
            sha256: z.ZodString;
            animated: z.ZodOptional<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            mime_type: string;
            sha256: string;
            animated?: boolean | undefined;
        }, {
            id: string;
            mime_type: string;
            sha256: string;
            animated?: boolean | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "sticker";
        sticker: {
            id: string;
            mime_type: string;
            sha256: string;
            animated?: boolean | undefined;
        };
    }, {
        type: "sticker";
        sticker: {
            id: string;
            mime_type: string;
            sha256: string;
            animated?: boolean | undefined;
        };
    }>, z.ZodObject<{
        type: z.ZodLiteral<"location">;
        location: z.ZodObject<{
            latitude: z.ZodNumber;
            longitude: z.ZodNumber;
            name: z.ZodOptional<z.ZodString>;
            address: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            latitude: number;
            longitude: number;
            address?: string | undefined;
            name?: string | undefined;
        }, {
            latitude: number;
            longitude: number;
            address?: string | undefined;
            name?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "location";
        location: {
            latitude: number;
            longitude: number;
            address?: string | undefined;
            name?: string | undefined;
        };
    }, {
        type: "location";
        location: {
            latitude: number;
            longitude: number;
            address?: string | undefined;
            name?: string | undefined;
        };
    }>, z.ZodObject<{
        type: z.ZodLiteral<"contacts">;
        contacts: z.ZodArray<z.ZodObject<{
            name: z.ZodObject<{
                formatted_name: z.ZodString;
                first_name: z.ZodOptional<z.ZodString>;
                last_name: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                formatted_name: string;
                first_name?: string | undefined;
                last_name?: string | undefined;
            }, {
                formatted_name: string;
                first_name?: string | undefined;
                last_name?: string | undefined;
            }>;
            phones: z.ZodOptional<z.ZodArray<z.ZodObject<{
                phone: z.ZodString;
                type: z.ZodOptional<z.ZodString>;
                wa_id: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                phone: string;
                type?: string | undefined;
                wa_id?: string | undefined;
            }, {
                phone: string;
                type?: string | undefined;
                wa_id?: string | undefined;
            }>, "many">>;
            emails: z.ZodOptional<z.ZodArray<z.ZodObject<{
                email: z.ZodString;
                type: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                email: string;
                type?: string | undefined;
            }, {
                email: string;
                type?: string | undefined;
            }>, "many">>;
        }, "strip", z.ZodTypeAny, {
            name: {
                formatted_name: string;
                first_name?: string | undefined;
                last_name?: string | undefined;
            };
            phones?: {
                phone: string;
                type?: string | undefined;
                wa_id?: string | undefined;
            }[] | undefined;
            emails?: {
                email: string;
                type?: string | undefined;
            }[] | undefined;
        }, {
            name: {
                formatted_name: string;
                first_name?: string | undefined;
                last_name?: string | undefined;
            };
            phones?: {
                phone: string;
                type?: string | undefined;
                wa_id?: string | undefined;
            }[] | undefined;
            emails?: {
                email: string;
                type?: string | undefined;
            }[] | undefined;
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        type: "contacts";
        contacts: {
            name: {
                formatted_name: string;
                first_name?: string | undefined;
                last_name?: string | undefined;
            };
            phones?: {
                phone: string;
                type?: string | undefined;
                wa_id?: string | undefined;
            }[] | undefined;
            emails?: {
                email: string;
                type?: string | undefined;
            }[] | undefined;
        }[];
    }, {
        type: "contacts";
        contacts: {
            name: {
                formatted_name: string;
                first_name?: string | undefined;
                last_name?: string | undefined;
            };
            phones?: {
                phone: string;
                type?: string | undefined;
                wa_id?: string | undefined;
            }[] | undefined;
            emails?: {
                email: string;
                type?: string | undefined;
            }[] | undefined;
        }[];
    }>, z.ZodUnion<[z.ZodObject<{
        type: z.ZodLiteral<"interactive">;
        interactive: z.ZodObject<{
            type: z.ZodLiteral<"button_reply">;
            button_reply: z.ZodObject<{
                id: z.ZodString;
                title: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                id: string;
                title: string;
            }, {
                id: string;
                title: string;
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "button_reply";
            button_reply: {
                id: string;
                title: string;
            };
        }, {
            type: "button_reply";
            button_reply: {
                id: string;
                title: string;
            };
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "interactive";
        interactive: {
            type: "button_reply";
            button_reply: {
                id: string;
                title: string;
            };
        };
    }, {
        type: "interactive";
        interactive: {
            type: "button_reply";
            button_reply: {
                id: string;
                title: string;
            };
        };
    }>, z.ZodObject<{
        type: z.ZodLiteral<"interactive">;
        interactive: z.ZodObject<{
            type: z.ZodLiteral<"list_reply">;
            list_reply: z.ZodObject<{
                id: z.ZodString;
                title: z.ZodString;
                description: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                id: string;
                title: string;
                description?: string | undefined;
            }, {
                id: string;
                title: string;
                description?: string | undefined;
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "list_reply";
            list_reply: {
                id: string;
                title: string;
                description?: string | undefined;
            };
        }, {
            type: "list_reply";
            list_reply: {
                id: string;
                title: string;
                description?: string | undefined;
            };
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "interactive";
        interactive: {
            type: "list_reply";
            list_reply: {
                id: string;
                title: string;
                description?: string | undefined;
            };
        };
    }, {
        type: "interactive";
        interactive: {
            type: "list_reply";
            list_reply: {
                id: string;
                title: string;
                description?: string | undefined;
            };
        };
    }>, z.ZodObject<{
        type: z.ZodLiteral<"interactive">;
        interactive: z.ZodObject<{
            type: z.ZodLiteral<"nfm_reply">;
            nfm_reply: z.ZodObject<{
                response_json: z.ZodString;
                body: z.ZodOptional<z.ZodString>;
                name: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                response_json: string;
                name?: string | undefined;
                body?: string | undefined;
            }, {
                response_json: string;
                name?: string | undefined;
                body?: string | undefined;
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "nfm_reply";
            nfm_reply: {
                response_json: string;
                name?: string | undefined;
                body?: string | undefined;
            };
        }, {
            type: "nfm_reply";
            nfm_reply: {
                response_json: string;
                name?: string | undefined;
                body?: string | undefined;
            };
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "interactive";
        interactive: {
            type: "nfm_reply";
            nfm_reply: {
                response_json: string;
                name?: string | undefined;
                body?: string | undefined;
            };
        };
    }, {
        type: "interactive";
        interactive: {
            type: "nfm_reply";
            nfm_reply: {
                response_json: string;
                name?: string | undefined;
                body?: string | undefined;
            };
        };
    }>]>]>>, "many">>;
    statuses: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        status: z.ZodEnum<["sent", "delivered", "read", "failed"]>;
        timestamp: z.ZodString;
        recipient_id: z.ZodString;
        conversation: z.ZodOptional<z.ZodObject<{
            id: z.ZodString;
            origin: z.ZodObject<{
                type: z.ZodEnum<["user_initiated", "business_initiated", "referral_conversion"]>;
            }, "strip", z.ZodTypeAny, {
                type: "user_initiated" | "business_initiated" | "referral_conversion";
            }, {
                type: "user_initiated" | "business_initiated" | "referral_conversion";
            }>;
            expiration_timestamp: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            origin: {
                type: "user_initiated" | "business_initiated" | "referral_conversion";
            };
            expiration_timestamp?: string | undefined;
        }, {
            id: string;
            origin: {
                type: "user_initiated" | "business_initiated" | "referral_conversion";
            };
            expiration_timestamp?: string | undefined;
        }>>;
        pricing: z.ZodOptional<z.ZodObject<{
            billable: z.ZodBoolean;
            pricing_model: z.ZodString;
            category: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            billable: boolean;
            pricing_model: string;
            category: string;
        }, {
            billable: boolean;
            pricing_model: string;
            category: string;
        }>>;
        errors: z.ZodOptional<z.ZodArray<z.ZodObject<{
            code: z.ZodNumber;
            title: z.ZodString;
            message: z.ZodOptional<z.ZodString>;
            error_data: z.ZodOptional<z.ZodObject<{
                details: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                details: string;
            }, {
                details: string;
            }>>;
        }, "strip", z.ZodTypeAny, {
            code: number;
            title: string;
            message?: string | undefined;
            error_data?: {
                details: string;
            } | undefined;
        }, {
            code: number;
            title: string;
            message?: string | undefined;
            error_data?: {
                details: string;
            } | undefined;
        }>, "many">>;
    }, "strip", z.ZodTypeAny, {
        status: "sent" | "delivered" | "read" | "failed";
        id: string;
        timestamp: string;
        recipient_id: string;
        conversation?: {
            id: string;
            origin: {
                type: "user_initiated" | "business_initiated" | "referral_conversion";
            };
            expiration_timestamp?: string | undefined;
        } | undefined;
        pricing?: {
            billable: boolean;
            pricing_model: string;
            category: string;
        } | undefined;
        errors?: {
            code: number;
            title: string;
            message?: string | undefined;
            error_data?: {
                details: string;
            } | undefined;
        }[] | undefined;
    }, {
        status: "sent" | "delivered" | "read" | "failed";
        id: string;
        timestamp: string;
        recipient_id: string;
        conversation?: {
            id: string;
            origin: {
                type: "user_initiated" | "business_initiated" | "referral_conversion";
            };
            expiration_timestamp?: string | undefined;
        } | undefined;
        pricing?: {
            billable: boolean;
            pricing_model: string;
            category: string;
        } | undefined;
        errors?: {
            code: number;
            title: string;
            message?: string | undefined;
            error_data?: {
                details: string;
            } | undefined;
        }[] | undefined;
    }>, "many">>;
    calls: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        from: z.ZodString;
        timestamp: z.ZodString;
        type: z.ZodLiteral<"voice">;
        call: z.ZodObject<{
            call_id: z.ZodString;
            status: z.ZodEnum<["ringing", "connected", "ended"]>;
            direction: z.ZodEnum<["inbound", "outbound"]>;
            duration: z.ZodOptional<z.ZodNumber>;
            end_reason: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            status: "ringing" | "connected" | "ended";
            call_id: string;
            direction: "inbound" | "outbound";
            duration?: number | undefined;
            end_reason?: string | undefined;
        }, {
            status: "ringing" | "connected" | "ended";
            call_id: string;
            direction: "inbound" | "outbound";
            duration?: number | undefined;
            end_reason?: string | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        type: "voice";
        id: string;
        timestamp: string;
        call: {
            status: "ringing" | "connected" | "ended";
            call_id: string;
            direction: "inbound" | "outbound";
            duration?: number | undefined;
            end_reason?: string | undefined;
        };
        from: string;
    }, {
        type: "voice";
        id: string;
        timestamp: string;
        call: {
            status: "ringing" | "connected" | "ended";
            call_id: string;
            direction: "inbound" | "outbound";
            duration?: number | undefined;
            end_reason?: string | undefined;
        };
        from: string;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    metadata: {
        display_phone_number: string;
        phone_number_id: string;
    };
    messaging_product: "whatsapp";
    messages?: ({
        id: string;
        timestamp: string;
        from: string;
        context?: {
            id: string;
            from: string;
        } | undefined;
    } & ({
        type: "text";
        text: {
            body: string;
        };
    } | {
        type: "image";
        image: {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        };
    } | {
        type: "video";
        video: {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        };
    } | {
        type: "audio";
        audio: {
            id: string;
            mime_type: string;
            sha256: string;
            voice?: boolean | undefined;
        };
    } | {
        type: "document";
        document: {
            id: string;
            mime_type: string;
            sha256: string;
            filename?: string | undefined;
            caption?: string | undefined;
        };
    } | {
        type: "sticker";
        sticker: {
            id: string;
            mime_type: string;
            sha256: string;
            animated?: boolean | undefined;
        };
    } | {
        type: "location";
        location: {
            latitude: number;
            longitude: number;
            address?: string | undefined;
            name?: string | undefined;
        };
    } | {
        type: "contacts";
        contacts: {
            name: {
                formatted_name: string;
                first_name?: string | undefined;
                last_name?: string | undefined;
            };
            phones?: {
                phone: string;
                type?: string | undefined;
                wa_id?: string | undefined;
            }[] | undefined;
            emails?: {
                email: string;
                type?: string | undefined;
            }[] | undefined;
        }[];
    } | {
        type: "interactive";
        interactive: {
            type: "button_reply";
            button_reply: {
                id: string;
                title: string;
            };
        };
    } | {
        type: "interactive";
        interactive: {
            type: "list_reply";
            list_reply: {
                id: string;
                title: string;
                description?: string | undefined;
            };
        };
    } | {
        type: "interactive";
        interactive: {
            type: "nfm_reply";
            nfm_reply: {
                response_json: string;
                name?: string | undefined;
                body?: string | undefined;
            };
        };
    }))[] | undefined;
    contacts?: {
        wa_id: string;
        profile: {
            name: string;
        };
    }[] | undefined;
    statuses?: {
        status: "sent" | "delivered" | "read" | "failed";
        id: string;
        timestamp: string;
        recipient_id: string;
        conversation?: {
            id: string;
            origin: {
                type: "user_initiated" | "business_initiated" | "referral_conversion";
            };
            expiration_timestamp?: string | undefined;
        } | undefined;
        pricing?: {
            billable: boolean;
            pricing_model: string;
            category: string;
        } | undefined;
        errors?: {
            code: number;
            title: string;
            message?: string | undefined;
            error_data?: {
                details: string;
            } | undefined;
        }[] | undefined;
    }[] | undefined;
    calls?: {
        type: "voice";
        id: string;
        timestamp: string;
        call: {
            status: "ringing" | "connected" | "ended";
            call_id: string;
            direction: "inbound" | "outbound";
            duration?: number | undefined;
            end_reason?: string | undefined;
        };
        from: string;
    }[] | undefined;
}, {
    metadata: {
        display_phone_number: string;
        phone_number_id: string;
    };
    messaging_product: "whatsapp";
    messages?: ({
        id: string;
        timestamp: string;
        from: string;
        context?: {
            id: string;
            from: string;
        } | undefined;
    } & ({
        type: "text";
        text: {
            body: string;
        };
    } | {
        type: "image";
        image: {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        };
    } | {
        type: "video";
        video: {
            id: string;
            mime_type: string;
            sha256: string;
            caption?: string | undefined;
        };
    } | {
        type: "audio";
        audio: {
            id: string;
            mime_type: string;
            sha256: string;
            voice?: boolean | undefined;
        };
    } | {
        type: "document";
        document: {
            id: string;
            mime_type: string;
            sha256: string;
            filename?: string | undefined;
            caption?: string | undefined;
        };
    } | {
        type: "sticker";
        sticker: {
            id: string;
            mime_type: string;
            sha256: string;
            animated?: boolean | undefined;
        };
    } | {
        type: "location";
        location: {
            latitude: number;
            longitude: number;
            address?: string | undefined;
            name?: string | undefined;
        };
    } | {
        type: "contacts";
        contacts: {
            name: {
                formatted_name: string;
                first_name?: string | undefined;
                last_name?: string | undefined;
            };
            phones?: {
                phone: string;
                type?: string | undefined;
                wa_id?: string | undefined;
            }[] | undefined;
            emails?: {
                email: string;
                type?: string | undefined;
            }[] | undefined;
        }[];
    } | {
        type: "interactive";
        interactive: {
            type: "button_reply";
            button_reply: {
                id: string;
                title: string;
            };
        };
    } | {
        type: "interactive";
        interactive: {
            type: "list_reply";
            list_reply: {
                id: string;
                title: string;
                description?: string | undefined;
            };
        };
    } | {
        type: "interactive";
        interactive: {
            type: "nfm_reply";
            nfm_reply: {
                response_json: string;
                name?: string | undefined;
                body?: string | undefined;
            };
        };
    }))[] | undefined;
    contacts?: {
        wa_id: string;
        profile: {
            name: string;
        };
    }[] | undefined;
    statuses?: {
        status: "sent" | "delivered" | "read" | "failed";
        id: string;
        timestamp: string;
        recipient_id: string;
        conversation?: {
            id: string;
            origin: {
                type: "user_initiated" | "business_initiated" | "referral_conversion";
            };
            expiration_timestamp?: string | undefined;
        } | undefined;
        pricing?: {
            billable: boolean;
            pricing_model: string;
            category: string;
        } | undefined;
        errors?: {
            code: number;
            title: string;
            message?: string | undefined;
            error_data?: {
                details: string;
            } | undefined;
        }[] | undefined;
    }[] | undefined;
    calls?: {
        type: "voice";
        id: string;
        timestamp: string;
        call: {
            status: "ringing" | "connected" | "ended";
            call_id: string;
            direction: "inbound" | "outbound";
            duration?: number | undefined;
            end_reason?: string | undefined;
        };
        from: string;
    }[] | undefined;
}>;
export declare const WebhookChangeSchema: z.ZodObject<{
    value: z.ZodObject<{
        messaging_product: z.ZodLiteral<"whatsapp">;
        metadata: z.ZodObject<{
            display_phone_number: z.ZodString;
            phone_number_id: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            display_phone_number: string;
            phone_number_id: string;
        }, {
            display_phone_number: string;
            phone_number_id: string;
        }>;
        contacts: z.ZodOptional<z.ZodArray<z.ZodObject<{
            wa_id: z.ZodString;
            profile: z.ZodObject<{
                name: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                name: string;
            }, {
                name: string;
            }>;
        }, "strip", z.ZodTypeAny, {
            wa_id: string;
            profile: {
                name: string;
            };
        }, {
            wa_id: string;
            profile: {
                name: string;
            };
        }>, "many">>;
        messages: z.ZodOptional<z.ZodArray<z.ZodIntersection<z.ZodObject<{
            id: z.ZodString;
            from: z.ZodString;
            timestamp: z.ZodString;
            context: z.ZodOptional<z.ZodObject<{
                from: z.ZodString;
                id: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                id: string;
                from: string;
            }, {
                id: string;
                from: string;
            }>>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            timestamp: string;
            from: string;
            context?: {
                id: string;
                from: string;
            } | undefined;
        }, {
            id: string;
            timestamp: string;
            from: string;
            context?: {
                id: string;
                from: string;
            } | undefined;
        }>, z.ZodUnion<[z.ZodObject<{
            type: z.ZodLiteral<"text">;
            text: z.ZodObject<{
                body: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                body: string;
            }, {
                body: string;
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "text";
            text: {
                body: string;
            };
        }, {
            type: "text";
            text: {
                body: string;
            };
        }>, z.ZodObject<{
            type: z.ZodLiteral<"image">;
            image: z.ZodObject<{
                id: z.ZodString;
                mime_type: z.ZodString;
                sha256: z.ZodString;
                caption: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            }, {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "image";
            image: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        }, {
            type: "image";
            image: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        }>, z.ZodObject<{
            type: z.ZodLiteral<"video">;
            video: z.ZodObject<{
                id: z.ZodString;
                mime_type: z.ZodString;
                sha256: z.ZodString;
                caption: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            }, {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "video";
            video: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        }, {
            type: "video";
            video: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        }>, z.ZodObject<{
            type: z.ZodLiteral<"audio">;
            audio: z.ZodObject<{
                id: z.ZodString;
                mime_type: z.ZodString;
                sha256: z.ZodString;
                voice: z.ZodOptional<z.ZodBoolean>;
            }, "strip", z.ZodTypeAny, {
                id: string;
                mime_type: string;
                sha256: string;
                voice?: boolean | undefined;
            }, {
                id: string;
                mime_type: string;
                sha256: string;
                voice?: boolean | undefined;
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "audio";
            audio: {
                id: string;
                mime_type: string;
                sha256: string;
                voice?: boolean | undefined;
            };
        }, {
            type: "audio";
            audio: {
                id: string;
                mime_type: string;
                sha256: string;
                voice?: boolean | undefined;
            };
        }>, z.ZodObject<{
            type: z.ZodLiteral<"document">;
            document: z.ZodObject<{
                id: z.ZodString;
                mime_type: z.ZodString;
                sha256: z.ZodString;
                filename: z.ZodOptional<z.ZodString>;
                caption: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                id: string;
                mime_type: string;
                sha256: string;
                filename?: string | undefined;
                caption?: string | undefined;
            }, {
                id: string;
                mime_type: string;
                sha256: string;
                filename?: string | undefined;
                caption?: string | undefined;
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "document";
            document: {
                id: string;
                mime_type: string;
                sha256: string;
                filename?: string | undefined;
                caption?: string | undefined;
            };
        }, {
            type: "document";
            document: {
                id: string;
                mime_type: string;
                sha256: string;
                filename?: string | undefined;
                caption?: string | undefined;
            };
        }>, z.ZodObject<{
            type: z.ZodLiteral<"sticker">;
            sticker: z.ZodObject<{
                id: z.ZodString;
                mime_type: z.ZodString;
                sha256: z.ZodString;
                animated: z.ZodOptional<z.ZodBoolean>;
            }, "strip", z.ZodTypeAny, {
                id: string;
                mime_type: string;
                sha256: string;
                animated?: boolean | undefined;
            }, {
                id: string;
                mime_type: string;
                sha256: string;
                animated?: boolean | undefined;
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "sticker";
            sticker: {
                id: string;
                mime_type: string;
                sha256: string;
                animated?: boolean | undefined;
            };
        }, {
            type: "sticker";
            sticker: {
                id: string;
                mime_type: string;
                sha256: string;
                animated?: boolean | undefined;
            };
        }>, z.ZodObject<{
            type: z.ZodLiteral<"location">;
            location: z.ZodObject<{
                latitude: z.ZodNumber;
                longitude: z.ZodNumber;
                name: z.ZodOptional<z.ZodString>;
                address: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                latitude: number;
                longitude: number;
                address?: string | undefined;
                name?: string | undefined;
            }, {
                latitude: number;
                longitude: number;
                address?: string | undefined;
                name?: string | undefined;
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "location";
            location: {
                latitude: number;
                longitude: number;
                address?: string | undefined;
                name?: string | undefined;
            };
        }, {
            type: "location";
            location: {
                latitude: number;
                longitude: number;
                address?: string | undefined;
                name?: string | undefined;
            };
        }>, z.ZodObject<{
            type: z.ZodLiteral<"contacts">;
            contacts: z.ZodArray<z.ZodObject<{
                name: z.ZodObject<{
                    formatted_name: z.ZodString;
                    first_name: z.ZodOptional<z.ZodString>;
                    last_name: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    formatted_name: string;
                    first_name?: string | undefined;
                    last_name?: string | undefined;
                }, {
                    formatted_name: string;
                    first_name?: string | undefined;
                    last_name?: string | undefined;
                }>;
                phones: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    phone: z.ZodString;
                    type: z.ZodOptional<z.ZodString>;
                    wa_id: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    phone: string;
                    type?: string | undefined;
                    wa_id?: string | undefined;
                }, {
                    phone: string;
                    type?: string | undefined;
                    wa_id?: string | undefined;
                }>, "many">>;
                emails: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    email: z.ZodString;
                    type: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    email: string;
                    type?: string | undefined;
                }, {
                    email: string;
                    type?: string | undefined;
                }>, "many">>;
            }, "strip", z.ZodTypeAny, {
                name: {
                    formatted_name: string;
                    first_name?: string | undefined;
                    last_name?: string | undefined;
                };
                phones?: {
                    phone: string;
                    type?: string | undefined;
                    wa_id?: string | undefined;
                }[] | undefined;
                emails?: {
                    email: string;
                    type?: string | undefined;
                }[] | undefined;
            }, {
                name: {
                    formatted_name: string;
                    first_name?: string | undefined;
                    last_name?: string | undefined;
                };
                phones?: {
                    phone: string;
                    type?: string | undefined;
                    wa_id?: string | undefined;
                }[] | undefined;
                emails?: {
                    email: string;
                    type?: string | undefined;
                }[] | undefined;
            }>, "many">;
        }, "strip", z.ZodTypeAny, {
            type: "contacts";
            contacts: {
                name: {
                    formatted_name: string;
                    first_name?: string | undefined;
                    last_name?: string | undefined;
                };
                phones?: {
                    phone: string;
                    type?: string | undefined;
                    wa_id?: string | undefined;
                }[] | undefined;
                emails?: {
                    email: string;
                    type?: string | undefined;
                }[] | undefined;
            }[];
        }, {
            type: "contacts";
            contacts: {
                name: {
                    formatted_name: string;
                    first_name?: string | undefined;
                    last_name?: string | undefined;
                };
                phones?: {
                    phone: string;
                    type?: string | undefined;
                    wa_id?: string | undefined;
                }[] | undefined;
                emails?: {
                    email: string;
                    type?: string | undefined;
                }[] | undefined;
            }[];
        }>, z.ZodUnion<[z.ZodObject<{
            type: z.ZodLiteral<"interactive">;
            interactive: z.ZodObject<{
                type: z.ZodLiteral<"button_reply">;
                button_reply: z.ZodObject<{
                    id: z.ZodString;
                    title: z.ZodString;
                }, "strip", z.ZodTypeAny, {
                    id: string;
                    title: string;
                }, {
                    id: string;
                    title: string;
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "button_reply";
                button_reply: {
                    id: string;
                    title: string;
                };
            }, {
                type: "button_reply";
                button_reply: {
                    id: string;
                    title: string;
                };
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "interactive";
            interactive: {
                type: "button_reply";
                button_reply: {
                    id: string;
                    title: string;
                };
            };
        }, {
            type: "interactive";
            interactive: {
                type: "button_reply";
                button_reply: {
                    id: string;
                    title: string;
                };
            };
        }>, z.ZodObject<{
            type: z.ZodLiteral<"interactive">;
            interactive: z.ZodObject<{
                type: z.ZodLiteral<"list_reply">;
                list_reply: z.ZodObject<{
                    id: z.ZodString;
                    title: z.ZodString;
                    description: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    id: string;
                    title: string;
                    description?: string | undefined;
                }, {
                    id: string;
                    title: string;
                    description?: string | undefined;
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "list_reply";
                list_reply: {
                    id: string;
                    title: string;
                    description?: string | undefined;
                };
            }, {
                type: "list_reply";
                list_reply: {
                    id: string;
                    title: string;
                    description?: string | undefined;
                };
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "interactive";
            interactive: {
                type: "list_reply";
                list_reply: {
                    id: string;
                    title: string;
                    description?: string | undefined;
                };
            };
        }, {
            type: "interactive";
            interactive: {
                type: "list_reply";
                list_reply: {
                    id: string;
                    title: string;
                    description?: string | undefined;
                };
            };
        }>, z.ZodObject<{
            type: z.ZodLiteral<"interactive">;
            interactive: z.ZodObject<{
                type: z.ZodLiteral<"nfm_reply">;
                nfm_reply: z.ZodObject<{
                    response_json: z.ZodString;
                    body: z.ZodOptional<z.ZodString>;
                    name: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    response_json: string;
                    name?: string | undefined;
                    body?: string | undefined;
                }, {
                    response_json: string;
                    name?: string | undefined;
                    body?: string | undefined;
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "nfm_reply";
                nfm_reply: {
                    response_json: string;
                    name?: string | undefined;
                    body?: string | undefined;
                };
            }, {
                type: "nfm_reply";
                nfm_reply: {
                    response_json: string;
                    name?: string | undefined;
                    body?: string | undefined;
                };
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "interactive";
            interactive: {
                type: "nfm_reply";
                nfm_reply: {
                    response_json: string;
                    name?: string | undefined;
                    body?: string | undefined;
                };
            };
        }, {
            type: "interactive";
            interactive: {
                type: "nfm_reply";
                nfm_reply: {
                    response_json: string;
                    name?: string | undefined;
                    body?: string | undefined;
                };
            };
        }>]>]>>, "many">>;
        statuses: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            status: z.ZodEnum<["sent", "delivered", "read", "failed"]>;
            timestamp: z.ZodString;
            recipient_id: z.ZodString;
            conversation: z.ZodOptional<z.ZodObject<{
                id: z.ZodString;
                origin: z.ZodObject<{
                    type: z.ZodEnum<["user_initiated", "business_initiated", "referral_conversion"]>;
                }, "strip", z.ZodTypeAny, {
                    type: "user_initiated" | "business_initiated" | "referral_conversion";
                }, {
                    type: "user_initiated" | "business_initiated" | "referral_conversion";
                }>;
                expiration_timestamp: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                id: string;
                origin: {
                    type: "user_initiated" | "business_initiated" | "referral_conversion";
                };
                expiration_timestamp?: string | undefined;
            }, {
                id: string;
                origin: {
                    type: "user_initiated" | "business_initiated" | "referral_conversion";
                };
                expiration_timestamp?: string | undefined;
            }>>;
            pricing: z.ZodOptional<z.ZodObject<{
                billable: z.ZodBoolean;
                pricing_model: z.ZodString;
                category: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                billable: boolean;
                pricing_model: string;
                category: string;
            }, {
                billable: boolean;
                pricing_model: string;
                category: string;
            }>>;
            errors: z.ZodOptional<z.ZodArray<z.ZodObject<{
                code: z.ZodNumber;
                title: z.ZodString;
                message: z.ZodOptional<z.ZodString>;
                error_data: z.ZodOptional<z.ZodObject<{
                    details: z.ZodString;
                }, "strip", z.ZodTypeAny, {
                    details: string;
                }, {
                    details: string;
                }>>;
            }, "strip", z.ZodTypeAny, {
                code: number;
                title: string;
                message?: string | undefined;
                error_data?: {
                    details: string;
                } | undefined;
            }, {
                code: number;
                title: string;
                message?: string | undefined;
                error_data?: {
                    details: string;
                } | undefined;
            }>, "many">>;
        }, "strip", z.ZodTypeAny, {
            status: "sent" | "delivered" | "read" | "failed";
            id: string;
            timestamp: string;
            recipient_id: string;
            conversation?: {
                id: string;
                origin: {
                    type: "user_initiated" | "business_initiated" | "referral_conversion";
                };
                expiration_timestamp?: string | undefined;
            } | undefined;
            pricing?: {
                billable: boolean;
                pricing_model: string;
                category: string;
            } | undefined;
            errors?: {
                code: number;
                title: string;
                message?: string | undefined;
                error_data?: {
                    details: string;
                } | undefined;
            }[] | undefined;
        }, {
            status: "sent" | "delivered" | "read" | "failed";
            id: string;
            timestamp: string;
            recipient_id: string;
            conversation?: {
                id: string;
                origin: {
                    type: "user_initiated" | "business_initiated" | "referral_conversion";
                };
                expiration_timestamp?: string | undefined;
            } | undefined;
            pricing?: {
                billable: boolean;
                pricing_model: string;
                category: string;
            } | undefined;
            errors?: {
                code: number;
                title: string;
                message?: string | undefined;
                error_data?: {
                    details: string;
                } | undefined;
            }[] | undefined;
        }>, "many">>;
        calls: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            from: z.ZodString;
            timestamp: z.ZodString;
            type: z.ZodLiteral<"voice">;
            call: z.ZodObject<{
                call_id: z.ZodString;
                status: z.ZodEnum<["ringing", "connected", "ended"]>;
                direction: z.ZodEnum<["inbound", "outbound"]>;
                duration: z.ZodOptional<z.ZodNumber>;
                end_reason: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                status: "ringing" | "connected" | "ended";
                call_id: string;
                direction: "inbound" | "outbound";
                duration?: number | undefined;
                end_reason?: string | undefined;
            }, {
                status: "ringing" | "connected" | "ended";
                call_id: string;
                direction: "inbound" | "outbound";
                duration?: number | undefined;
                end_reason?: string | undefined;
            }>;
        }, "strip", z.ZodTypeAny, {
            type: "voice";
            id: string;
            timestamp: string;
            call: {
                status: "ringing" | "connected" | "ended";
                call_id: string;
                direction: "inbound" | "outbound";
                duration?: number | undefined;
                end_reason?: string | undefined;
            };
            from: string;
        }, {
            type: "voice";
            id: string;
            timestamp: string;
            call: {
                status: "ringing" | "connected" | "ended";
                call_id: string;
                direction: "inbound" | "outbound";
                duration?: number | undefined;
                end_reason?: string | undefined;
            };
            from: string;
        }>, "many">>;
    }, "strip", z.ZodTypeAny, {
        metadata: {
            display_phone_number: string;
            phone_number_id: string;
        };
        messaging_product: "whatsapp";
        messages?: ({
            id: string;
            timestamp: string;
            from: string;
            context?: {
                id: string;
                from: string;
            } | undefined;
        } & ({
            type: "text";
            text: {
                body: string;
            };
        } | {
            type: "image";
            image: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        } | {
            type: "video";
            video: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        } | {
            type: "audio";
            audio: {
                id: string;
                mime_type: string;
                sha256: string;
                voice?: boolean | undefined;
            };
        } | {
            type: "document";
            document: {
                id: string;
                mime_type: string;
                sha256: string;
                filename?: string | undefined;
                caption?: string | undefined;
            };
        } | {
            type: "sticker";
            sticker: {
                id: string;
                mime_type: string;
                sha256: string;
                animated?: boolean | undefined;
            };
        } | {
            type: "location";
            location: {
                latitude: number;
                longitude: number;
                address?: string | undefined;
                name?: string | undefined;
            };
        } | {
            type: "contacts";
            contacts: {
                name: {
                    formatted_name: string;
                    first_name?: string | undefined;
                    last_name?: string | undefined;
                };
                phones?: {
                    phone: string;
                    type?: string | undefined;
                    wa_id?: string | undefined;
                }[] | undefined;
                emails?: {
                    email: string;
                    type?: string | undefined;
                }[] | undefined;
            }[];
        } | {
            type: "interactive";
            interactive: {
                type: "button_reply";
                button_reply: {
                    id: string;
                    title: string;
                };
            };
        } | {
            type: "interactive";
            interactive: {
                type: "list_reply";
                list_reply: {
                    id: string;
                    title: string;
                    description?: string | undefined;
                };
            };
        } | {
            type: "interactive";
            interactive: {
                type: "nfm_reply";
                nfm_reply: {
                    response_json: string;
                    name?: string | undefined;
                    body?: string | undefined;
                };
            };
        }))[] | undefined;
        contacts?: {
            wa_id: string;
            profile: {
                name: string;
            };
        }[] | undefined;
        statuses?: {
            status: "sent" | "delivered" | "read" | "failed";
            id: string;
            timestamp: string;
            recipient_id: string;
            conversation?: {
                id: string;
                origin: {
                    type: "user_initiated" | "business_initiated" | "referral_conversion";
                };
                expiration_timestamp?: string | undefined;
            } | undefined;
            pricing?: {
                billable: boolean;
                pricing_model: string;
                category: string;
            } | undefined;
            errors?: {
                code: number;
                title: string;
                message?: string | undefined;
                error_data?: {
                    details: string;
                } | undefined;
            }[] | undefined;
        }[] | undefined;
        calls?: {
            type: "voice";
            id: string;
            timestamp: string;
            call: {
                status: "ringing" | "connected" | "ended";
                call_id: string;
                direction: "inbound" | "outbound";
                duration?: number | undefined;
                end_reason?: string | undefined;
            };
            from: string;
        }[] | undefined;
    }, {
        metadata: {
            display_phone_number: string;
            phone_number_id: string;
        };
        messaging_product: "whatsapp";
        messages?: ({
            id: string;
            timestamp: string;
            from: string;
            context?: {
                id: string;
                from: string;
            } | undefined;
        } & ({
            type: "text";
            text: {
                body: string;
            };
        } | {
            type: "image";
            image: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        } | {
            type: "video";
            video: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        } | {
            type: "audio";
            audio: {
                id: string;
                mime_type: string;
                sha256: string;
                voice?: boolean | undefined;
            };
        } | {
            type: "document";
            document: {
                id: string;
                mime_type: string;
                sha256: string;
                filename?: string | undefined;
                caption?: string | undefined;
            };
        } | {
            type: "sticker";
            sticker: {
                id: string;
                mime_type: string;
                sha256: string;
                animated?: boolean | undefined;
            };
        } | {
            type: "location";
            location: {
                latitude: number;
                longitude: number;
                address?: string | undefined;
                name?: string | undefined;
            };
        } | {
            type: "contacts";
            contacts: {
                name: {
                    formatted_name: string;
                    first_name?: string | undefined;
                    last_name?: string | undefined;
                };
                phones?: {
                    phone: string;
                    type?: string | undefined;
                    wa_id?: string | undefined;
                }[] | undefined;
                emails?: {
                    email: string;
                    type?: string | undefined;
                }[] | undefined;
            }[];
        } | {
            type: "interactive";
            interactive: {
                type: "button_reply";
                button_reply: {
                    id: string;
                    title: string;
                };
            };
        } | {
            type: "interactive";
            interactive: {
                type: "list_reply";
                list_reply: {
                    id: string;
                    title: string;
                    description?: string | undefined;
                };
            };
        } | {
            type: "interactive";
            interactive: {
                type: "nfm_reply";
                nfm_reply: {
                    response_json: string;
                    name?: string | undefined;
                    body?: string | undefined;
                };
            };
        }))[] | undefined;
        contacts?: {
            wa_id: string;
            profile: {
                name: string;
            };
        }[] | undefined;
        statuses?: {
            status: "sent" | "delivered" | "read" | "failed";
            id: string;
            timestamp: string;
            recipient_id: string;
            conversation?: {
                id: string;
                origin: {
                    type: "user_initiated" | "business_initiated" | "referral_conversion";
                };
                expiration_timestamp?: string | undefined;
            } | undefined;
            pricing?: {
                billable: boolean;
                pricing_model: string;
                category: string;
            } | undefined;
            errors?: {
                code: number;
                title: string;
                message?: string | undefined;
                error_data?: {
                    details: string;
                } | undefined;
            }[] | undefined;
        }[] | undefined;
        calls?: {
            type: "voice";
            id: string;
            timestamp: string;
            call: {
                status: "ringing" | "connected" | "ended";
                call_id: string;
                direction: "inbound" | "outbound";
                duration?: number | undefined;
                end_reason?: string | undefined;
            };
            from: string;
        }[] | undefined;
    }>;
    field: z.ZodLiteral<"messages">;
}, "strip", z.ZodTypeAny, {
    value: {
        metadata: {
            display_phone_number: string;
            phone_number_id: string;
        };
        messaging_product: "whatsapp";
        messages?: ({
            id: string;
            timestamp: string;
            from: string;
            context?: {
                id: string;
                from: string;
            } | undefined;
        } & ({
            type: "text";
            text: {
                body: string;
            };
        } | {
            type: "image";
            image: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        } | {
            type: "video";
            video: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        } | {
            type: "audio";
            audio: {
                id: string;
                mime_type: string;
                sha256: string;
                voice?: boolean | undefined;
            };
        } | {
            type: "document";
            document: {
                id: string;
                mime_type: string;
                sha256: string;
                filename?: string | undefined;
                caption?: string | undefined;
            };
        } | {
            type: "sticker";
            sticker: {
                id: string;
                mime_type: string;
                sha256: string;
                animated?: boolean | undefined;
            };
        } | {
            type: "location";
            location: {
                latitude: number;
                longitude: number;
                address?: string | undefined;
                name?: string | undefined;
            };
        } | {
            type: "contacts";
            contacts: {
                name: {
                    formatted_name: string;
                    first_name?: string | undefined;
                    last_name?: string | undefined;
                };
                phones?: {
                    phone: string;
                    type?: string | undefined;
                    wa_id?: string | undefined;
                }[] | undefined;
                emails?: {
                    email: string;
                    type?: string | undefined;
                }[] | undefined;
            }[];
        } | {
            type: "interactive";
            interactive: {
                type: "button_reply";
                button_reply: {
                    id: string;
                    title: string;
                };
            };
        } | {
            type: "interactive";
            interactive: {
                type: "list_reply";
                list_reply: {
                    id: string;
                    title: string;
                    description?: string | undefined;
                };
            };
        } | {
            type: "interactive";
            interactive: {
                type: "nfm_reply";
                nfm_reply: {
                    response_json: string;
                    name?: string | undefined;
                    body?: string | undefined;
                };
            };
        }))[] | undefined;
        contacts?: {
            wa_id: string;
            profile: {
                name: string;
            };
        }[] | undefined;
        statuses?: {
            status: "sent" | "delivered" | "read" | "failed";
            id: string;
            timestamp: string;
            recipient_id: string;
            conversation?: {
                id: string;
                origin: {
                    type: "user_initiated" | "business_initiated" | "referral_conversion";
                };
                expiration_timestamp?: string | undefined;
            } | undefined;
            pricing?: {
                billable: boolean;
                pricing_model: string;
                category: string;
            } | undefined;
            errors?: {
                code: number;
                title: string;
                message?: string | undefined;
                error_data?: {
                    details: string;
                } | undefined;
            }[] | undefined;
        }[] | undefined;
        calls?: {
            type: "voice";
            id: string;
            timestamp: string;
            call: {
                status: "ringing" | "connected" | "ended";
                call_id: string;
                direction: "inbound" | "outbound";
                duration?: number | undefined;
                end_reason?: string | undefined;
            };
            from: string;
        }[] | undefined;
    };
    field: "messages";
}, {
    value: {
        metadata: {
            display_phone_number: string;
            phone_number_id: string;
        };
        messaging_product: "whatsapp";
        messages?: ({
            id: string;
            timestamp: string;
            from: string;
            context?: {
                id: string;
                from: string;
            } | undefined;
        } & ({
            type: "text";
            text: {
                body: string;
            };
        } | {
            type: "image";
            image: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        } | {
            type: "video";
            video: {
                id: string;
                mime_type: string;
                sha256: string;
                caption?: string | undefined;
            };
        } | {
            type: "audio";
            audio: {
                id: string;
                mime_type: string;
                sha256: string;
                voice?: boolean | undefined;
            };
        } | {
            type: "document";
            document: {
                id: string;
                mime_type: string;
                sha256: string;
                filename?: string | undefined;
                caption?: string | undefined;
            };
        } | {
            type: "sticker";
            sticker: {
                id: string;
                mime_type: string;
                sha256: string;
                animated?: boolean | undefined;
            };
        } | {
            type: "location";
            location: {
                latitude: number;
                longitude: number;
                address?: string | undefined;
                name?: string | undefined;
            };
        } | {
            type: "contacts";
            contacts: {
                name: {
                    formatted_name: string;
                    first_name?: string | undefined;
                    last_name?: string | undefined;
                };
                phones?: {
                    phone: string;
                    type?: string | undefined;
                    wa_id?: string | undefined;
                }[] | undefined;
                emails?: {
                    email: string;
                    type?: string | undefined;
                }[] | undefined;
            }[];
        } | {
            type: "interactive";
            interactive: {
                type: "button_reply";
                button_reply: {
                    id: string;
                    title: string;
                };
            };
        } | {
            type: "interactive";
            interactive: {
                type: "list_reply";
                list_reply: {
                    id: string;
                    title: string;
                    description?: string | undefined;
                };
            };
        } | {
            type: "interactive";
            interactive: {
                type: "nfm_reply";
                nfm_reply: {
                    response_json: string;
                    name?: string | undefined;
                    body?: string | undefined;
                };
            };
        }))[] | undefined;
        contacts?: {
            wa_id: string;
            profile: {
                name: string;
            };
        }[] | undefined;
        statuses?: {
            status: "sent" | "delivered" | "read" | "failed";
            id: string;
            timestamp: string;
            recipient_id: string;
            conversation?: {
                id: string;
                origin: {
                    type: "user_initiated" | "business_initiated" | "referral_conversion";
                };
                expiration_timestamp?: string | undefined;
            } | undefined;
            pricing?: {
                billable: boolean;
                pricing_model: string;
                category: string;
            } | undefined;
            errors?: {
                code: number;
                title: string;
                message?: string | undefined;
                error_data?: {
                    details: string;
                } | undefined;
            }[] | undefined;
        }[] | undefined;
        calls?: {
            type: "voice";
            id: string;
            timestamp: string;
            call: {
                status: "ringing" | "connected" | "ended";
                call_id: string;
                direction: "inbound" | "outbound";
                duration?: number | undefined;
                end_reason?: string | undefined;
            };
            from: string;
        }[] | undefined;
    };
    field: "messages";
}>;
export declare const WebhookEntrySchema: z.ZodObject<{
    id: z.ZodString;
    changes: z.ZodArray<z.ZodObject<{
        value: z.ZodObject<{
            messaging_product: z.ZodLiteral<"whatsapp">;
            metadata: z.ZodObject<{
                display_phone_number: z.ZodString;
                phone_number_id: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                display_phone_number: string;
                phone_number_id: string;
            }, {
                display_phone_number: string;
                phone_number_id: string;
            }>;
            contacts: z.ZodOptional<z.ZodArray<z.ZodObject<{
                wa_id: z.ZodString;
                profile: z.ZodObject<{
                    name: z.ZodString;
                }, "strip", z.ZodTypeAny, {
                    name: string;
                }, {
                    name: string;
                }>;
            }, "strip", z.ZodTypeAny, {
                wa_id: string;
                profile: {
                    name: string;
                };
            }, {
                wa_id: string;
                profile: {
                    name: string;
                };
            }>, "many">>;
            messages: z.ZodOptional<z.ZodArray<z.ZodIntersection<z.ZodObject<{
                id: z.ZodString;
                from: z.ZodString;
                timestamp: z.ZodString;
                context: z.ZodOptional<z.ZodObject<{
                    from: z.ZodString;
                    id: z.ZodString;
                }, "strip", z.ZodTypeAny, {
                    id: string;
                    from: string;
                }, {
                    id: string;
                    from: string;
                }>>;
            }, "strip", z.ZodTypeAny, {
                id: string;
                timestamp: string;
                from: string;
                context?: {
                    id: string;
                    from: string;
                } | undefined;
            }, {
                id: string;
                timestamp: string;
                from: string;
                context?: {
                    id: string;
                    from: string;
                } | undefined;
            }>, z.ZodUnion<[z.ZodObject<{
                type: z.ZodLiteral<"text">;
                text: z.ZodObject<{
                    body: z.ZodString;
                }, "strip", z.ZodTypeAny, {
                    body: string;
                }, {
                    body: string;
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "text";
                text: {
                    body: string;
                };
            }, {
                type: "text";
                text: {
                    body: string;
                };
            }>, z.ZodObject<{
                type: z.ZodLiteral<"image">;
                image: z.ZodObject<{
                    id: z.ZodString;
                    mime_type: z.ZodString;
                    sha256: z.ZodString;
                    caption: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                }, {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "image";
                image: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            }, {
                type: "image";
                image: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            }>, z.ZodObject<{
                type: z.ZodLiteral<"video">;
                video: z.ZodObject<{
                    id: z.ZodString;
                    mime_type: z.ZodString;
                    sha256: z.ZodString;
                    caption: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                }, {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "video";
                video: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            }, {
                type: "video";
                video: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            }>, z.ZodObject<{
                type: z.ZodLiteral<"audio">;
                audio: z.ZodObject<{
                    id: z.ZodString;
                    mime_type: z.ZodString;
                    sha256: z.ZodString;
                    voice: z.ZodOptional<z.ZodBoolean>;
                }, "strip", z.ZodTypeAny, {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    voice?: boolean | undefined;
                }, {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    voice?: boolean | undefined;
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "audio";
                audio: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    voice?: boolean | undefined;
                };
            }, {
                type: "audio";
                audio: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    voice?: boolean | undefined;
                };
            }>, z.ZodObject<{
                type: z.ZodLiteral<"document">;
                document: z.ZodObject<{
                    id: z.ZodString;
                    mime_type: z.ZodString;
                    sha256: z.ZodString;
                    filename: z.ZodOptional<z.ZodString>;
                    caption: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    filename?: string | undefined;
                    caption?: string | undefined;
                }, {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    filename?: string | undefined;
                    caption?: string | undefined;
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "document";
                document: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    filename?: string | undefined;
                    caption?: string | undefined;
                };
            }, {
                type: "document";
                document: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    filename?: string | undefined;
                    caption?: string | undefined;
                };
            }>, z.ZodObject<{
                type: z.ZodLiteral<"sticker">;
                sticker: z.ZodObject<{
                    id: z.ZodString;
                    mime_type: z.ZodString;
                    sha256: z.ZodString;
                    animated: z.ZodOptional<z.ZodBoolean>;
                }, "strip", z.ZodTypeAny, {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    animated?: boolean | undefined;
                }, {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    animated?: boolean | undefined;
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "sticker";
                sticker: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    animated?: boolean | undefined;
                };
            }, {
                type: "sticker";
                sticker: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    animated?: boolean | undefined;
                };
            }>, z.ZodObject<{
                type: z.ZodLiteral<"location">;
                location: z.ZodObject<{
                    latitude: z.ZodNumber;
                    longitude: z.ZodNumber;
                    name: z.ZodOptional<z.ZodString>;
                    address: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    latitude: number;
                    longitude: number;
                    address?: string | undefined;
                    name?: string | undefined;
                }, {
                    latitude: number;
                    longitude: number;
                    address?: string | undefined;
                    name?: string | undefined;
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "location";
                location: {
                    latitude: number;
                    longitude: number;
                    address?: string | undefined;
                    name?: string | undefined;
                };
            }, {
                type: "location";
                location: {
                    latitude: number;
                    longitude: number;
                    address?: string | undefined;
                    name?: string | undefined;
                };
            }>, z.ZodObject<{
                type: z.ZodLiteral<"contacts">;
                contacts: z.ZodArray<z.ZodObject<{
                    name: z.ZodObject<{
                        formatted_name: z.ZodString;
                        first_name: z.ZodOptional<z.ZodString>;
                        last_name: z.ZodOptional<z.ZodString>;
                    }, "strip", z.ZodTypeAny, {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    }, {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    }>;
                    phones: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        phone: z.ZodString;
                        type: z.ZodOptional<z.ZodString>;
                        wa_id: z.ZodOptional<z.ZodString>;
                    }, "strip", z.ZodTypeAny, {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }, {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }>, "many">>;
                    emails: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        email: z.ZodString;
                        type: z.ZodOptional<z.ZodString>;
                    }, "strip", z.ZodTypeAny, {
                        email: string;
                        type?: string | undefined;
                    }, {
                        email: string;
                        type?: string | undefined;
                    }>, "many">>;
                }, "strip", z.ZodTypeAny, {
                    name: {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    };
                    phones?: {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }[] | undefined;
                    emails?: {
                        email: string;
                        type?: string | undefined;
                    }[] | undefined;
                }, {
                    name: {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    };
                    phones?: {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }[] | undefined;
                    emails?: {
                        email: string;
                        type?: string | undefined;
                    }[] | undefined;
                }>, "many">;
            }, "strip", z.ZodTypeAny, {
                type: "contacts";
                contacts: {
                    name: {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    };
                    phones?: {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }[] | undefined;
                    emails?: {
                        email: string;
                        type?: string | undefined;
                    }[] | undefined;
                }[];
            }, {
                type: "contacts";
                contacts: {
                    name: {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    };
                    phones?: {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }[] | undefined;
                    emails?: {
                        email: string;
                        type?: string | undefined;
                    }[] | undefined;
                }[];
            }>, z.ZodUnion<[z.ZodObject<{
                type: z.ZodLiteral<"interactive">;
                interactive: z.ZodObject<{
                    type: z.ZodLiteral<"button_reply">;
                    button_reply: z.ZodObject<{
                        id: z.ZodString;
                        title: z.ZodString;
                    }, "strip", z.ZodTypeAny, {
                        id: string;
                        title: string;
                    }, {
                        id: string;
                        title: string;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "button_reply";
                    button_reply: {
                        id: string;
                        title: string;
                    };
                }, {
                    type: "button_reply";
                    button_reply: {
                        id: string;
                        title: string;
                    };
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "interactive";
                interactive: {
                    type: "button_reply";
                    button_reply: {
                        id: string;
                        title: string;
                    };
                };
            }, {
                type: "interactive";
                interactive: {
                    type: "button_reply";
                    button_reply: {
                        id: string;
                        title: string;
                    };
                };
            }>, z.ZodObject<{
                type: z.ZodLiteral<"interactive">;
                interactive: z.ZodObject<{
                    type: z.ZodLiteral<"list_reply">;
                    list_reply: z.ZodObject<{
                        id: z.ZodString;
                        title: z.ZodString;
                        description: z.ZodOptional<z.ZodString>;
                    }, "strip", z.ZodTypeAny, {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    }, {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "list_reply";
                    list_reply: {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    };
                }, {
                    type: "list_reply";
                    list_reply: {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    };
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "interactive";
                interactive: {
                    type: "list_reply";
                    list_reply: {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    };
                };
            }, {
                type: "interactive";
                interactive: {
                    type: "list_reply";
                    list_reply: {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    };
                };
            }>, z.ZodObject<{
                type: z.ZodLiteral<"interactive">;
                interactive: z.ZodObject<{
                    type: z.ZodLiteral<"nfm_reply">;
                    nfm_reply: z.ZodObject<{
                        response_json: z.ZodString;
                        body: z.ZodOptional<z.ZodString>;
                        name: z.ZodOptional<z.ZodString>;
                    }, "strip", z.ZodTypeAny, {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    }, {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "nfm_reply";
                    nfm_reply: {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    };
                }, {
                    type: "nfm_reply";
                    nfm_reply: {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    };
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "interactive";
                interactive: {
                    type: "nfm_reply";
                    nfm_reply: {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    };
                };
            }, {
                type: "interactive";
                interactive: {
                    type: "nfm_reply";
                    nfm_reply: {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    };
                };
            }>]>]>>, "many">>;
            statuses: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                status: z.ZodEnum<["sent", "delivered", "read", "failed"]>;
                timestamp: z.ZodString;
                recipient_id: z.ZodString;
                conversation: z.ZodOptional<z.ZodObject<{
                    id: z.ZodString;
                    origin: z.ZodObject<{
                        type: z.ZodEnum<["user_initiated", "business_initiated", "referral_conversion"]>;
                    }, "strip", z.ZodTypeAny, {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    }, {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    }>;
                    expiration_timestamp: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    id: string;
                    origin: {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    };
                    expiration_timestamp?: string | undefined;
                }, {
                    id: string;
                    origin: {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    };
                    expiration_timestamp?: string | undefined;
                }>>;
                pricing: z.ZodOptional<z.ZodObject<{
                    billable: z.ZodBoolean;
                    pricing_model: z.ZodString;
                    category: z.ZodString;
                }, "strip", z.ZodTypeAny, {
                    billable: boolean;
                    pricing_model: string;
                    category: string;
                }, {
                    billable: boolean;
                    pricing_model: string;
                    category: string;
                }>>;
                errors: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    code: z.ZodNumber;
                    title: z.ZodString;
                    message: z.ZodOptional<z.ZodString>;
                    error_data: z.ZodOptional<z.ZodObject<{
                        details: z.ZodString;
                    }, "strip", z.ZodTypeAny, {
                        details: string;
                    }, {
                        details: string;
                    }>>;
                }, "strip", z.ZodTypeAny, {
                    code: number;
                    title: string;
                    message?: string | undefined;
                    error_data?: {
                        details: string;
                    } | undefined;
                }, {
                    code: number;
                    title: string;
                    message?: string | undefined;
                    error_data?: {
                        details: string;
                    } | undefined;
                }>, "many">>;
            }, "strip", z.ZodTypeAny, {
                status: "sent" | "delivered" | "read" | "failed";
                id: string;
                timestamp: string;
                recipient_id: string;
                conversation?: {
                    id: string;
                    origin: {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    };
                    expiration_timestamp?: string | undefined;
                } | undefined;
                pricing?: {
                    billable: boolean;
                    pricing_model: string;
                    category: string;
                } | undefined;
                errors?: {
                    code: number;
                    title: string;
                    message?: string | undefined;
                    error_data?: {
                        details: string;
                    } | undefined;
                }[] | undefined;
            }, {
                status: "sent" | "delivered" | "read" | "failed";
                id: string;
                timestamp: string;
                recipient_id: string;
                conversation?: {
                    id: string;
                    origin: {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    };
                    expiration_timestamp?: string | undefined;
                } | undefined;
                pricing?: {
                    billable: boolean;
                    pricing_model: string;
                    category: string;
                } | undefined;
                errors?: {
                    code: number;
                    title: string;
                    message?: string | undefined;
                    error_data?: {
                        details: string;
                    } | undefined;
                }[] | undefined;
            }>, "many">>;
            calls: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                from: z.ZodString;
                timestamp: z.ZodString;
                type: z.ZodLiteral<"voice">;
                call: z.ZodObject<{
                    call_id: z.ZodString;
                    status: z.ZodEnum<["ringing", "connected", "ended"]>;
                    direction: z.ZodEnum<["inbound", "outbound"]>;
                    duration: z.ZodOptional<z.ZodNumber>;
                    end_reason: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    status: "ringing" | "connected" | "ended";
                    call_id: string;
                    direction: "inbound" | "outbound";
                    duration?: number | undefined;
                    end_reason?: string | undefined;
                }, {
                    status: "ringing" | "connected" | "ended";
                    call_id: string;
                    direction: "inbound" | "outbound";
                    duration?: number | undefined;
                    end_reason?: string | undefined;
                }>;
            }, "strip", z.ZodTypeAny, {
                type: "voice";
                id: string;
                timestamp: string;
                call: {
                    status: "ringing" | "connected" | "ended";
                    call_id: string;
                    direction: "inbound" | "outbound";
                    duration?: number | undefined;
                    end_reason?: string | undefined;
                };
                from: string;
            }, {
                type: "voice";
                id: string;
                timestamp: string;
                call: {
                    status: "ringing" | "connected" | "ended";
                    call_id: string;
                    direction: "inbound" | "outbound";
                    duration?: number | undefined;
                    end_reason?: string | undefined;
                };
                from: string;
            }>, "many">>;
        }, "strip", z.ZodTypeAny, {
            metadata: {
                display_phone_number: string;
                phone_number_id: string;
            };
            messaging_product: "whatsapp";
            messages?: ({
                id: string;
                timestamp: string;
                from: string;
                context?: {
                    id: string;
                    from: string;
                } | undefined;
            } & ({
                type: "text";
                text: {
                    body: string;
                };
            } | {
                type: "image";
                image: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "video";
                video: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "audio";
                audio: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    voice?: boolean | undefined;
                };
            } | {
                type: "document";
                document: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    filename?: string | undefined;
                    caption?: string | undefined;
                };
            } | {
                type: "sticker";
                sticker: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    animated?: boolean | undefined;
                };
            } | {
                type: "location";
                location: {
                    latitude: number;
                    longitude: number;
                    address?: string | undefined;
                    name?: string | undefined;
                };
            } | {
                type: "contacts";
                contacts: {
                    name: {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    };
                    phones?: {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }[] | undefined;
                    emails?: {
                        email: string;
                        type?: string | undefined;
                    }[] | undefined;
                }[];
            } | {
                type: "interactive";
                interactive: {
                    type: "button_reply";
                    button_reply: {
                        id: string;
                        title: string;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "list_reply";
                    list_reply: {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "nfm_reply";
                    nfm_reply: {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    };
                };
            }))[] | undefined;
            contacts?: {
                wa_id: string;
                profile: {
                    name: string;
                };
            }[] | undefined;
            statuses?: {
                status: "sent" | "delivered" | "read" | "failed";
                id: string;
                timestamp: string;
                recipient_id: string;
                conversation?: {
                    id: string;
                    origin: {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    };
                    expiration_timestamp?: string | undefined;
                } | undefined;
                pricing?: {
                    billable: boolean;
                    pricing_model: string;
                    category: string;
                } | undefined;
                errors?: {
                    code: number;
                    title: string;
                    message?: string | undefined;
                    error_data?: {
                        details: string;
                    } | undefined;
                }[] | undefined;
            }[] | undefined;
            calls?: {
                type: "voice";
                id: string;
                timestamp: string;
                call: {
                    status: "ringing" | "connected" | "ended";
                    call_id: string;
                    direction: "inbound" | "outbound";
                    duration?: number | undefined;
                    end_reason?: string | undefined;
                };
                from: string;
            }[] | undefined;
        }, {
            metadata: {
                display_phone_number: string;
                phone_number_id: string;
            };
            messaging_product: "whatsapp";
            messages?: ({
                id: string;
                timestamp: string;
                from: string;
                context?: {
                    id: string;
                    from: string;
                } | undefined;
            } & ({
                type: "text";
                text: {
                    body: string;
                };
            } | {
                type: "image";
                image: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "video";
                video: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "audio";
                audio: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    voice?: boolean | undefined;
                };
            } | {
                type: "document";
                document: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    filename?: string | undefined;
                    caption?: string | undefined;
                };
            } | {
                type: "sticker";
                sticker: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    animated?: boolean | undefined;
                };
            } | {
                type: "location";
                location: {
                    latitude: number;
                    longitude: number;
                    address?: string | undefined;
                    name?: string | undefined;
                };
            } | {
                type: "contacts";
                contacts: {
                    name: {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    };
                    phones?: {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }[] | undefined;
                    emails?: {
                        email: string;
                        type?: string | undefined;
                    }[] | undefined;
                }[];
            } | {
                type: "interactive";
                interactive: {
                    type: "button_reply";
                    button_reply: {
                        id: string;
                        title: string;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "list_reply";
                    list_reply: {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "nfm_reply";
                    nfm_reply: {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    };
                };
            }))[] | undefined;
            contacts?: {
                wa_id: string;
                profile: {
                    name: string;
                };
            }[] | undefined;
            statuses?: {
                status: "sent" | "delivered" | "read" | "failed";
                id: string;
                timestamp: string;
                recipient_id: string;
                conversation?: {
                    id: string;
                    origin: {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    };
                    expiration_timestamp?: string | undefined;
                } | undefined;
                pricing?: {
                    billable: boolean;
                    pricing_model: string;
                    category: string;
                } | undefined;
                errors?: {
                    code: number;
                    title: string;
                    message?: string | undefined;
                    error_data?: {
                        details: string;
                    } | undefined;
                }[] | undefined;
            }[] | undefined;
            calls?: {
                type: "voice";
                id: string;
                timestamp: string;
                call: {
                    status: "ringing" | "connected" | "ended";
                    call_id: string;
                    direction: "inbound" | "outbound";
                    duration?: number | undefined;
                    end_reason?: string | undefined;
                };
                from: string;
            }[] | undefined;
        }>;
        field: z.ZodLiteral<"messages">;
    }, "strip", z.ZodTypeAny, {
        value: {
            metadata: {
                display_phone_number: string;
                phone_number_id: string;
            };
            messaging_product: "whatsapp";
            messages?: ({
                id: string;
                timestamp: string;
                from: string;
                context?: {
                    id: string;
                    from: string;
                } | undefined;
            } & ({
                type: "text";
                text: {
                    body: string;
                };
            } | {
                type: "image";
                image: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "video";
                video: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "audio";
                audio: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    voice?: boolean | undefined;
                };
            } | {
                type: "document";
                document: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    filename?: string | undefined;
                    caption?: string | undefined;
                };
            } | {
                type: "sticker";
                sticker: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    animated?: boolean | undefined;
                };
            } | {
                type: "location";
                location: {
                    latitude: number;
                    longitude: number;
                    address?: string | undefined;
                    name?: string | undefined;
                };
            } | {
                type: "contacts";
                contacts: {
                    name: {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    };
                    phones?: {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }[] | undefined;
                    emails?: {
                        email: string;
                        type?: string | undefined;
                    }[] | undefined;
                }[];
            } | {
                type: "interactive";
                interactive: {
                    type: "button_reply";
                    button_reply: {
                        id: string;
                        title: string;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "list_reply";
                    list_reply: {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "nfm_reply";
                    nfm_reply: {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    };
                };
            }))[] | undefined;
            contacts?: {
                wa_id: string;
                profile: {
                    name: string;
                };
            }[] | undefined;
            statuses?: {
                status: "sent" | "delivered" | "read" | "failed";
                id: string;
                timestamp: string;
                recipient_id: string;
                conversation?: {
                    id: string;
                    origin: {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    };
                    expiration_timestamp?: string | undefined;
                } | undefined;
                pricing?: {
                    billable: boolean;
                    pricing_model: string;
                    category: string;
                } | undefined;
                errors?: {
                    code: number;
                    title: string;
                    message?: string | undefined;
                    error_data?: {
                        details: string;
                    } | undefined;
                }[] | undefined;
            }[] | undefined;
            calls?: {
                type: "voice";
                id: string;
                timestamp: string;
                call: {
                    status: "ringing" | "connected" | "ended";
                    call_id: string;
                    direction: "inbound" | "outbound";
                    duration?: number | undefined;
                    end_reason?: string | undefined;
                };
                from: string;
            }[] | undefined;
        };
        field: "messages";
    }, {
        value: {
            metadata: {
                display_phone_number: string;
                phone_number_id: string;
            };
            messaging_product: "whatsapp";
            messages?: ({
                id: string;
                timestamp: string;
                from: string;
                context?: {
                    id: string;
                    from: string;
                } | undefined;
            } & ({
                type: "text";
                text: {
                    body: string;
                };
            } | {
                type: "image";
                image: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "video";
                video: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "audio";
                audio: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    voice?: boolean | undefined;
                };
            } | {
                type: "document";
                document: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    filename?: string | undefined;
                    caption?: string | undefined;
                };
            } | {
                type: "sticker";
                sticker: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    animated?: boolean | undefined;
                };
            } | {
                type: "location";
                location: {
                    latitude: number;
                    longitude: number;
                    address?: string | undefined;
                    name?: string | undefined;
                };
            } | {
                type: "contacts";
                contacts: {
                    name: {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    };
                    phones?: {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }[] | undefined;
                    emails?: {
                        email: string;
                        type?: string | undefined;
                    }[] | undefined;
                }[];
            } | {
                type: "interactive";
                interactive: {
                    type: "button_reply";
                    button_reply: {
                        id: string;
                        title: string;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "list_reply";
                    list_reply: {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "nfm_reply";
                    nfm_reply: {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    };
                };
            }))[] | undefined;
            contacts?: {
                wa_id: string;
                profile: {
                    name: string;
                };
            }[] | undefined;
            statuses?: {
                status: "sent" | "delivered" | "read" | "failed";
                id: string;
                timestamp: string;
                recipient_id: string;
                conversation?: {
                    id: string;
                    origin: {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    };
                    expiration_timestamp?: string | undefined;
                } | undefined;
                pricing?: {
                    billable: boolean;
                    pricing_model: string;
                    category: string;
                } | undefined;
                errors?: {
                    code: number;
                    title: string;
                    message?: string | undefined;
                    error_data?: {
                        details: string;
                    } | undefined;
                }[] | undefined;
            }[] | undefined;
            calls?: {
                type: "voice";
                id: string;
                timestamp: string;
                call: {
                    status: "ringing" | "connected" | "ended";
                    call_id: string;
                    direction: "inbound" | "outbound";
                    duration?: number | undefined;
                    end_reason?: string | undefined;
                };
                from: string;
            }[] | undefined;
        };
        field: "messages";
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    id: string;
    changes: {
        value: {
            metadata: {
                display_phone_number: string;
                phone_number_id: string;
            };
            messaging_product: "whatsapp";
            messages?: ({
                id: string;
                timestamp: string;
                from: string;
                context?: {
                    id: string;
                    from: string;
                } | undefined;
            } & ({
                type: "text";
                text: {
                    body: string;
                };
            } | {
                type: "image";
                image: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "video";
                video: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "audio";
                audio: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    voice?: boolean | undefined;
                };
            } | {
                type: "document";
                document: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    filename?: string | undefined;
                    caption?: string | undefined;
                };
            } | {
                type: "sticker";
                sticker: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    animated?: boolean | undefined;
                };
            } | {
                type: "location";
                location: {
                    latitude: number;
                    longitude: number;
                    address?: string | undefined;
                    name?: string | undefined;
                };
            } | {
                type: "contacts";
                contacts: {
                    name: {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    };
                    phones?: {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }[] | undefined;
                    emails?: {
                        email: string;
                        type?: string | undefined;
                    }[] | undefined;
                }[];
            } | {
                type: "interactive";
                interactive: {
                    type: "button_reply";
                    button_reply: {
                        id: string;
                        title: string;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "list_reply";
                    list_reply: {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "nfm_reply";
                    nfm_reply: {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    };
                };
            }))[] | undefined;
            contacts?: {
                wa_id: string;
                profile: {
                    name: string;
                };
            }[] | undefined;
            statuses?: {
                status: "sent" | "delivered" | "read" | "failed";
                id: string;
                timestamp: string;
                recipient_id: string;
                conversation?: {
                    id: string;
                    origin: {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    };
                    expiration_timestamp?: string | undefined;
                } | undefined;
                pricing?: {
                    billable: boolean;
                    pricing_model: string;
                    category: string;
                } | undefined;
                errors?: {
                    code: number;
                    title: string;
                    message?: string | undefined;
                    error_data?: {
                        details: string;
                    } | undefined;
                }[] | undefined;
            }[] | undefined;
            calls?: {
                type: "voice";
                id: string;
                timestamp: string;
                call: {
                    status: "ringing" | "connected" | "ended";
                    call_id: string;
                    direction: "inbound" | "outbound";
                    duration?: number | undefined;
                    end_reason?: string | undefined;
                };
                from: string;
            }[] | undefined;
        };
        field: "messages";
    }[];
}, {
    id: string;
    changes: {
        value: {
            metadata: {
                display_phone_number: string;
                phone_number_id: string;
            };
            messaging_product: "whatsapp";
            messages?: ({
                id: string;
                timestamp: string;
                from: string;
                context?: {
                    id: string;
                    from: string;
                } | undefined;
            } & ({
                type: "text";
                text: {
                    body: string;
                };
            } | {
                type: "image";
                image: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "video";
                video: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    caption?: string | undefined;
                };
            } | {
                type: "audio";
                audio: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    voice?: boolean | undefined;
                };
            } | {
                type: "document";
                document: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    filename?: string | undefined;
                    caption?: string | undefined;
                };
            } | {
                type: "sticker";
                sticker: {
                    id: string;
                    mime_type: string;
                    sha256: string;
                    animated?: boolean | undefined;
                };
            } | {
                type: "location";
                location: {
                    latitude: number;
                    longitude: number;
                    address?: string | undefined;
                    name?: string | undefined;
                };
            } | {
                type: "contacts";
                contacts: {
                    name: {
                        formatted_name: string;
                        first_name?: string | undefined;
                        last_name?: string | undefined;
                    };
                    phones?: {
                        phone: string;
                        type?: string | undefined;
                        wa_id?: string | undefined;
                    }[] | undefined;
                    emails?: {
                        email: string;
                        type?: string | undefined;
                    }[] | undefined;
                }[];
            } | {
                type: "interactive";
                interactive: {
                    type: "button_reply";
                    button_reply: {
                        id: string;
                        title: string;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "list_reply";
                    list_reply: {
                        id: string;
                        title: string;
                        description?: string | undefined;
                    };
                };
            } | {
                type: "interactive";
                interactive: {
                    type: "nfm_reply";
                    nfm_reply: {
                        response_json: string;
                        name?: string | undefined;
                        body?: string | undefined;
                    };
                };
            }))[] | undefined;
            contacts?: {
                wa_id: string;
                profile: {
                    name: string;
                };
            }[] | undefined;
            statuses?: {
                status: "sent" | "delivered" | "read" | "failed";
                id: string;
                timestamp: string;
                recipient_id: string;
                conversation?: {
                    id: string;
                    origin: {
                        type: "user_initiated" | "business_initiated" | "referral_conversion";
                    };
                    expiration_timestamp?: string | undefined;
                } | undefined;
                pricing?: {
                    billable: boolean;
                    pricing_model: string;
                    category: string;
                } | undefined;
                errors?: {
                    code: number;
                    title: string;
                    message?: string | undefined;
                    error_data?: {
                        details: string;
                    } | undefined;
                }[] | undefined;
            }[] | undefined;
            calls?: {
                type: "voice";
                id: string;
                timestamp: string;
                call: {
                    status: "ringing" | "connected" | "ended";
                    call_id: string;
                    direction: "inbound" | "outbound";
                    duration?: number | undefined;
                    end_reason?: string | undefined;
                };
                from: string;
            }[] | undefined;
        };
        field: "messages";
    }[];
}>;
export declare const WebhookEventSchema: z.ZodObject<{
    object: z.ZodLiteral<"whatsapp_business_account">;
    entry: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        changes: z.ZodArray<z.ZodObject<{
            value: z.ZodObject<{
                messaging_product: z.ZodLiteral<"whatsapp">;
                metadata: z.ZodObject<{
                    display_phone_number: z.ZodString;
                    phone_number_id: z.ZodString;
                }, "strip", z.ZodTypeAny, {
                    display_phone_number: string;
                    phone_number_id: string;
                }, {
                    display_phone_number: string;
                    phone_number_id: string;
                }>;
                contacts: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    wa_id: z.ZodString;
                    profile: z.ZodObject<{
                        name: z.ZodString;
                    }, "strip", z.ZodTypeAny, {
                        name: string;
                    }, {
                        name: string;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    wa_id: string;
                    profile: {
                        name: string;
                    };
                }, {
                    wa_id: string;
                    profile: {
                        name: string;
                    };
                }>, "many">>;
                messages: z.ZodOptional<z.ZodArray<z.ZodIntersection<z.ZodObject<{
                    id: z.ZodString;
                    from: z.ZodString;
                    timestamp: z.ZodString;
                    context: z.ZodOptional<z.ZodObject<{
                        from: z.ZodString;
                        id: z.ZodString;
                    }, "strip", z.ZodTypeAny, {
                        id: string;
                        from: string;
                    }, {
                        id: string;
                        from: string;
                    }>>;
                }, "strip", z.ZodTypeAny, {
                    id: string;
                    timestamp: string;
                    from: string;
                    context?: {
                        id: string;
                        from: string;
                    } | undefined;
                }, {
                    id: string;
                    timestamp: string;
                    from: string;
                    context?: {
                        id: string;
                        from: string;
                    } | undefined;
                }>, z.ZodUnion<[z.ZodObject<{
                    type: z.ZodLiteral<"text">;
                    text: z.ZodObject<{
                        body: z.ZodString;
                    }, "strip", z.ZodTypeAny, {
                        body: string;
                    }, {
                        body: string;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "text";
                    text: {
                        body: string;
                    };
                }, {
                    type: "text";
                    text: {
                        body: string;
                    };
                }>, z.ZodObject<{
                    type: z.ZodLiteral<"image">;
                    image: z.ZodObject<{
                        id: z.ZodString;
                        mime_type: z.ZodString;
                        sha256: z.ZodString;
                        caption: z.ZodOptional<z.ZodString>;
                    }, "strip", z.ZodTypeAny, {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    }, {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "image";
                    image: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                }, {
                    type: "image";
                    image: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                }>, z.ZodObject<{
                    type: z.ZodLiteral<"video">;
                    video: z.ZodObject<{
                        id: z.ZodString;
                        mime_type: z.ZodString;
                        sha256: z.ZodString;
                        caption: z.ZodOptional<z.ZodString>;
                    }, "strip", z.ZodTypeAny, {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    }, {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "video";
                    video: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                }, {
                    type: "video";
                    video: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                }>, z.ZodObject<{
                    type: z.ZodLiteral<"audio">;
                    audio: z.ZodObject<{
                        id: z.ZodString;
                        mime_type: z.ZodString;
                        sha256: z.ZodString;
                        voice: z.ZodOptional<z.ZodBoolean>;
                    }, "strip", z.ZodTypeAny, {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    }, {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "audio";
                    audio: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    };
                }, {
                    type: "audio";
                    audio: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    };
                }>, z.ZodObject<{
                    type: z.ZodLiteral<"document">;
                    document: z.ZodObject<{
                        id: z.ZodString;
                        mime_type: z.ZodString;
                        sha256: z.ZodString;
                        filename: z.ZodOptional<z.ZodString>;
                        caption: z.ZodOptional<z.ZodString>;
                    }, "strip", z.ZodTypeAny, {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    }, {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "document";
                    document: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    };
                }, {
                    type: "document";
                    document: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    };
                }>, z.ZodObject<{
                    type: z.ZodLiteral<"sticker">;
                    sticker: z.ZodObject<{
                        id: z.ZodString;
                        mime_type: z.ZodString;
                        sha256: z.ZodString;
                        animated: z.ZodOptional<z.ZodBoolean>;
                    }, "strip", z.ZodTypeAny, {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    }, {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "sticker";
                    sticker: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    };
                }, {
                    type: "sticker";
                    sticker: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    };
                }>, z.ZodObject<{
                    type: z.ZodLiteral<"location">;
                    location: z.ZodObject<{
                        latitude: z.ZodNumber;
                        longitude: z.ZodNumber;
                        name: z.ZodOptional<z.ZodString>;
                        address: z.ZodOptional<z.ZodString>;
                    }, "strip", z.ZodTypeAny, {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    }, {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "location";
                    location: {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    };
                }, {
                    type: "location";
                    location: {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    };
                }>, z.ZodObject<{
                    type: z.ZodLiteral<"contacts">;
                    contacts: z.ZodArray<z.ZodObject<{
                        name: z.ZodObject<{
                            formatted_name: z.ZodString;
                            first_name: z.ZodOptional<z.ZodString>;
                            last_name: z.ZodOptional<z.ZodString>;
                        }, "strip", z.ZodTypeAny, {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        }, {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        }>;
                        phones: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            phone: z.ZodString;
                            type: z.ZodOptional<z.ZodString>;
                            wa_id: z.ZodOptional<z.ZodString>;
                        }, "strip", z.ZodTypeAny, {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }, {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }>, "many">>;
                        emails: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            email: z.ZodString;
                            type: z.ZodOptional<z.ZodString>;
                        }, "strip", z.ZodTypeAny, {
                            email: string;
                            type?: string | undefined;
                        }, {
                            email: string;
                            type?: string | undefined;
                        }>, "many">>;
                    }, "strip", z.ZodTypeAny, {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }, {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }>, "many">;
                }, "strip", z.ZodTypeAny, {
                    type: "contacts";
                    contacts: {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }[];
                }, {
                    type: "contacts";
                    contacts: {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }[];
                }>, z.ZodUnion<[z.ZodObject<{
                    type: z.ZodLiteral<"interactive">;
                    interactive: z.ZodObject<{
                        type: z.ZodLiteral<"button_reply">;
                        button_reply: z.ZodObject<{
                            id: z.ZodString;
                            title: z.ZodString;
                        }, "strip", z.ZodTypeAny, {
                            id: string;
                            title: string;
                        }, {
                            id: string;
                            title: string;
                        }>;
                    }, "strip", z.ZodTypeAny, {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    }, {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "interactive";
                    interactive: {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    };
                }, {
                    type: "interactive";
                    interactive: {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    };
                }>, z.ZodObject<{
                    type: z.ZodLiteral<"interactive">;
                    interactive: z.ZodObject<{
                        type: z.ZodLiteral<"list_reply">;
                        list_reply: z.ZodObject<{
                            id: z.ZodString;
                            title: z.ZodString;
                            description: z.ZodOptional<z.ZodString>;
                        }, "strip", z.ZodTypeAny, {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        }, {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        }>;
                    }, "strip", z.ZodTypeAny, {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    }, {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "interactive";
                    interactive: {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    };
                }, {
                    type: "interactive";
                    interactive: {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    };
                }>, z.ZodObject<{
                    type: z.ZodLiteral<"interactive">;
                    interactive: z.ZodObject<{
                        type: z.ZodLiteral<"nfm_reply">;
                        nfm_reply: z.ZodObject<{
                            response_json: z.ZodString;
                            body: z.ZodOptional<z.ZodString>;
                            name: z.ZodOptional<z.ZodString>;
                        }, "strip", z.ZodTypeAny, {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        }, {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        }>;
                    }, "strip", z.ZodTypeAny, {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    }, {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "interactive";
                    interactive: {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    };
                }, {
                    type: "interactive";
                    interactive: {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    };
                }>]>]>>, "many">>;
                statuses: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    status: z.ZodEnum<["sent", "delivered", "read", "failed"]>;
                    timestamp: z.ZodString;
                    recipient_id: z.ZodString;
                    conversation: z.ZodOptional<z.ZodObject<{
                        id: z.ZodString;
                        origin: z.ZodObject<{
                            type: z.ZodEnum<["user_initiated", "business_initiated", "referral_conversion"]>;
                        }, "strip", z.ZodTypeAny, {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        }, {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        }>;
                        expiration_timestamp: z.ZodOptional<z.ZodString>;
                    }, "strip", z.ZodTypeAny, {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    }, {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    }>>;
                    pricing: z.ZodOptional<z.ZodObject<{
                        billable: z.ZodBoolean;
                        pricing_model: z.ZodString;
                        category: z.ZodString;
                    }, "strip", z.ZodTypeAny, {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    }, {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    }>>;
                    errors: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        code: z.ZodNumber;
                        title: z.ZodString;
                        message: z.ZodOptional<z.ZodString>;
                        error_data: z.ZodOptional<z.ZodObject<{
                            details: z.ZodString;
                        }, "strip", z.ZodTypeAny, {
                            details: string;
                        }, {
                            details: string;
                        }>>;
                    }, "strip", z.ZodTypeAny, {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }, {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }>, "many">>;
                }, "strip", z.ZodTypeAny, {
                    status: "sent" | "delivered" | "read" | "failed";
                    id: string;
                    timestamp: string;
                    recipient_id: string;
                    conversation?: {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    } | undefined;
                    pricing?: {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    } | undefined;
                    errors?: {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }[] | undefined;
                }, {
                    status: "sent" | "delivered" | "read" | "failed";
                    id: string;
                    timestamp: string;
                    recipient_id: string;
                    conversation?: {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    } | undefined;
                    pricing?: {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    } | undefined;
                    errors?: {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }[] | undefined;
                }>, "many">>;
                calls: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    from: z.ZodString;
                    timestamp: z.ZodString;
                    type: z.ZodLiteral<"voice">;
                    call: z.ZodObject<{
                        call_id: z.ZodString;
                        status: z.ZodEnum<["ringing", "connected", "ended"]>;
                        direction: z.ZodEnum<["inbound", "outbound"]>;
                        duration: z.ZodOptional<z.ZodNumber>;
                        end_reason: z.ZodOptional<z.ZodString>;
                    }, "strip", z.ZodTypeAny, {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    }, {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    type: "voice";
                    id: string;
                    timestamp: string;
                    call: {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    };
                    from: string;
                }, {
                    type: "voice";
                    id: string;
                    timestamp: string;
                    call: {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    };
                    from: string;
                }>, "many">>;
            }, "strip", z.ZodTypeAny, {
                metadata: {
                    display_phone_number: string;
                    phone_number_id: string;
                };
                messaging_product: "whatsapp";
                messages?: ({
                    id: string;
                    timestamp: string;
                    from: string;
                    context?: {
                        id: string;
                        from: string;
                    } | undefined;
                } & ({
                    type: "text";
                    text: {
                        body: string;
                    };
                } | {
                    type: "image";
                    image: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "video";
                    video: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "audio";
                    audio: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    };
                } | {
                    type: "document";
                    document: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    };
                } | {
                    type: "sticker";
                    sticker: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    };
                } | {
                    type: "location";
                    location: {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    };
                } | {
                    type: "contacts";
                    contacts: {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }[];
                } | {
                    type: "interactive";
                    interactive: {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    };
                }))[] | undefined;
                contacts?: {
                    wa_id: string;
                    profile: {
                        name: string;
                    };
                }[] | undefined;
                statuses?: {
                    status: "sent" | "delivered" | "read" | "failed";
                    id: string;
                    timestamp: string;
                    recipient_id: string;
                    conversation?: {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    } | undefined;
                    pricing?: {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    } | undefined;
                    errors?: {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }[] | undefined;
                }[] | undefined;
                calls?: {
                    type: "voice";
                    id: string;
                    timestamp: string;
                    call: {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    };
                    from: string;
                }[] | undefined;
            }, {
                metadata: {
                    display_phone_number: string;
                    phone_number_id: string;
                };
                messaging_product: "whatsapp";
                messages?: ({
                    id: string;
                    timestamp: string;
                    from: string;
                    context?: {
                        id: string;
                        from: string;
                    } | undefined;
                } & ({
                    type: "text";
                    text: {
                        body: string;
                    };
                } | {
                    type: "image";
                    image: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "video";
                    video: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "audio";
                    audio: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    };
                } | {
                    type: "document";
                    document: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    };
                } | {
                    type: "sticker";
                    sticker: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    };
                } | {
                    type: "location";
                    location: {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    };
                } | {
                    type: "contacts";
                    contacts: {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }[];
                } | {
                    type: "interactive";
                    interactive: {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    };
                }))[] | undefined;
                contacts?: {
                    wa_id: string;
                    profile: {
                        name: string;
                    };
                }[] | undefined;
                statuses?: {
                    status: "sent" | "delivered" | "read" | "failed";
                    id: string;
                    timestamp: string;
                    recipient_id: string;
                    conversation?: {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    } | undefined;
                    pricing?: {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    } | undefined;
                    errors?: {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }[] | undefined;
                }[] | undefined;
                calls?: {
                    type: "voice";
                    id: string;
                    timestamp: string;
                    call: {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    };
                    from: string;
                }[] | undefined;
            }>;
            field: z.ZodLiteral<"messages">;
        }, "strip", z.ZodTypeAny, {
            value: {
                metadata: {
                    display_phone_number: string;
                    phone_number_id: string;
                };
                messaging_product: "whatsapp";
                messages?: ({
                    id: string;
                    timestamp: string;
                    from: string;
                    context?: {
                        id: string;
                        from: string;
                    } | undefined;
                } & ({
                    type: "text";
                    text: {
                        body: string;
                    };
                } | {
                    type: "image";
                    image: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "video";
                    video: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "audio";
                    audio: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    };
                } | {
                    type: "document";
                    document: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    };
                } | {
                    type: "sticker";
                    sticker: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    };
                } | {
                    type: "location";
                    location: {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    };
                } | {
                    type: "contacts";
                    contacts: {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }[];
                } | {
                    type: "interactive";
                    interactive: {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    };
                }))[] | undefined;
                contacts?: {
                    wa_id: string;
                    profile: {
                        name: string;
                    };
                }[] | undefined;
                statuses?: {
                    status: "sent" | "delivered" | "read" | "failed";
                    id: string;
                    timestamp: string;
                    recipient_id: string;
                    conversation?: {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    } | undefined;
                    pricing?: {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    } | undefined;
                    errors?: {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }[] | undefined;
                }[] | undefined;
                calls?: {
                    type: "voice";
                    id: string;
                    timestamp: string;
                    call: {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    };
                    from: string;
                }[] | undefined;
            };
            field: "messages";
        }, {
            value: {
                metadata: {
                    display_phone_number: string;
                    phone_number_id: string;
                };
                messaging_product: "whatsapp";
                messages?: ({
                    id: string;
                    timestamp: string;
                    from: string;
                    context?: {
                        id: string;
                        from: string;
                    } | undefined;
                } & ({
                    type: "text";
                    text: {
                        body: string;
                    };
                } | {
                    type: "image";
                    image: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "video";
                    video: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "audio";
                    audio: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    };
                } | {
                    type: "document";
                    document: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    };
                } | {
                    type: "sticker";
                    sticker: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    };
                } | {
                    type: "location";
                    location: {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    };
                } | {
                    type: "contacts";
                    contacts: {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }[];
                } | {
                    type: "interactive";
                    interactive: {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    };
                }))[] | undefined;
                contacts?: {
                    wa_id: string;
                    profile: {
                        name: string;
                    };
                }[] | undefined;
                statuses?: {
                    status: "sent" | "delivered" | "read" | "failed";
                    id: string;
                    timestamp: string;
                    recipient_id: string;
                    conversation?: {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    } | undefined;
                    pricing?: {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    } | undefined;
                    errors?: {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }[] | undefined;
                }[] | undefined;
                calls?: {
                    type: "voice";
                    id: string;
                    timestamp: string;
                    call: {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    };
                    from: string;
                }[] | undefined;
            };
            field: "messages";
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        id: string;
        changes: {
            value: {
                metadata: {
                    display_phone_number: string;
                    phone_number_id: string;
                };
                messaging_product: "whatsapp";
                messages?: ({
                    id: string;
                    timestamp: string;
                    from: string;
                    context?: {
                        id: string;
                        from: string;
                    } | undefined;
                } & ({
                    type: "text";
                    text: {
                        body: string;
                    };
                } | {
                    type: "image";
                    image: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "video";
                    video: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "audio";
                    audio: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    };
                } | {
                    type: "document";
                    document: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    };
                } | {
                    type: "sticker";
                    sticker: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    };
                } | {
                    type: "location";
                    location: {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    };
                } | {
                    type: "contacts";
                    contacts: {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }[];
                } | {
                    type: "interactive";
                    interactive: {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    };
                }))[] | undefined;
                contacts?: {
                    wa_id: string;
                    profile: {
                        name: string;
                    };
                }[] | undefined;
                statuses?: {
                    status: "sent" | "delivered" | "read" | "failed";
                    id: string;
                    timestamp: string;
                    recipient_id: string;
                    conversation?: {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    } | undefined;
                    pricing?: {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    } | undefined;
                    errors?: {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }[] | undefined;
                }[] | undefined;
                calls?: {
                    type: "voice";
                    id: string;
                    timestamp: string;
                    call: {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    };
                    from: string;
                }[] | undefined;
            };
            field: "messages";
        }[];
    }, {
        id: string;
        changes: {
            value: {
                metadata: {
                    display_phone_number: string;
                    phone_number_id: string;
                };
                messaging_product: "whatsapp";
                messages?: ({
                    id: string;
                    timestamp: string;
                    from: string;
                    context?: {
                        id: string;
                        from: string;
                    } | undefined;
                } & ({
                    type: "text";
                    text: {
                        body: string;
                    };
                } | {
                    type: "image";
                    image: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "video";
                    video: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "audio";
                    audio: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    };
                } | {
                    type: "document";
                    document: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    };
                } | {
                    type: "sticker";
                    sticker: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    };
                } | {
                    type: "location";
                    location: {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    };
                } | {
                    type: "contacts";
                    contacts: {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }[];
                } | {
                    type: "interactive";
                    interactive: {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    };
                }))[] | undefined;
                contacts?: {
                    wa_id: string;
                    profile: {
                        name: string;
                    };
                }[] | undefined;
                statuses?: {
                    status: "sent" | "delivered" | "read" | "failed";
                    id: string;
                    timestamp: string;
                    recipient_id: string;
                    conversation?: {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    } | undefined;
                    pricing?: {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    } | undefined;
                    errors?: {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }[] | undefined;
                }[] | undefined;
                calls?: {
                    type: "voice";
                    id: string;
                    timestamp: string;
                    call: {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    };
                    from: string;
                }[] | undefined;
            };
            field: "messages";
        }[];
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    object: "whatsapp_business_account";
    entry: {
        id: string;
        changes: {
            value: {
                metadata: {
                    display_phone_number: string;
                    phone_number_id: string;
                };
                messaging_product: "whatsapp";
                messages?: ({
                    id: string;
                    timestamp: string;
                    from: string;
                    context?: {
                        id: string;
                        from: string;
                    } | undefined;
                } & ({
                    type: "text";
                    text: {
                        body: string;
                    };
                } | {
                    type: "image";
                    image: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "video";
                    video: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "audio";
                    audio: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    };
                } | {
                    type: "document";
                    document: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    };
                } | {
                    type: "sticker";
                    sticker: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    };
                } | {
                    type: "location";
                    location: {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    };
                } | {
                    type: "contacts";
                    contacts: {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }[];
                } | {
                    type: "interactive";
                    interactive: {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    };
                }))[] | undefined;
                contacts?: {
                    wa_id: string;
                    profile: {
                        name: string;
                    };
                }[] | undefined;
                statuses?: {
                    status: "sent" | "delivered" | "read" | "failed";
                    id: string;
                    timestamp: string;
                    recipient_id: string;
                    conversation?: {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    } | undefined;
                    pricing?: {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    } | undefined;
                    errors?: {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }[] | undefined;
                }[] | undefined;
                calls?: {
                    type: "voice";
                    id: string;
                    timestamp: string;
                    call: {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    };
                    from: string;
                }[] | undefined;
            };
            field: "messages";
        }[];
    }[];
}, {
    object: "whatsapp_business_account";
    entry: {
        id: string;
        changes: {
            value: {
                metadata: {
                    display_phone_number: string;
                    phone_number_id: string;
                };
                messaging_product: "whatsapp";
                messages?: ({
                    id: string;
                    timestamp: string;
                    from: string;
                    context?: {
                        id: string;
                        from: string;
                    } | undefined;
                } & ({
                    type: "text";
                    text: {
                        body: string;
                    };
                } | {
                    type: "image";
                    image: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "video";
                    video: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        caption?: string | undefined;
                    };
                } | {
                    type: "audio";
                    audio: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        voice?: boolean | undefined;
                    };
                } | {
                    type: "document";
                    document: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        filename?: string | undefined;
                        caption?: string | undefined;
                    };
                } | {
                    type: "sticker";
                    sticker: {
                        id: string;
                        mime_type: string;
                        sha256: string;
                        animated?: boolean | undefined;
                    };
                } | {
                    type: "location";
                    location: {
                        latitude: number;
                        longitude: number;
                        address?: string | undefined;
                        name?: string | undefined;
                    };
                } | {
                    type: "contacts";
                    contacts: {
                        name: {
                            formatted_name: string;
                            first_name?: string | undefined;
                            last_name?: string | undefined;
                        };
                        phones?: {
                            phone: string;
                            type?: string | undefined;
                            wa_id?: string | undefined;
                        }[] | undefined;
                        emails?: {
                            email: string;
                            type?: string | undefined;
                        }[] | undefined;
                    }[];
                } | {
                    type: "interactive";
                    interactive: {
                        type: "button_reply";
                        button_reply: {
                            id: string;
                            title: string;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "list_reply";
                        list_reply: {
                            id: string;
                            title: string;
                            description?: string | undefined;
                        };
                    };
                } | {
                    type: "interactive";
                    interactive: {
                        type: "nfm_reply";
                        nfm_reply: {
                            response_json: string;
                            name?: string | undefined;
                            body?: string | undefined;
                        };
                    };
                }))[] | undefined;
                contacts?: {
                    wa_id: string;
                    profile: {
                        name: string;
                    };
                }[] | undefined;
                statuses?: {
                    status: "sent" | "delivered" | "read" | "failed";
                    id: string;
                    timestamp: string;
                    recipient_id: string;
                    conversation?: {
                        id: string;
                        origin: {
                            type: "user_initiated" | "business_initiated" | "referral_conversion";
                        };
                        expiration_timestamp?: string | undefined;
                    } | undefined;
                    pricing?: {
                        billable: boolean;
                        pricing_model: string;
                        category: string;
                    } | undefined;
                    errors?: {
                        code: number;
                        title: string;
                        message?: string | undefined;
                        error_data?: {
                            details: string;
                        } | undefined;
                    }[] | undefined;
                }[] | undefined;
                calls?: {
                    type: "voice";
                    id: string;
                    timestamp: string;
                    call: {
                        status: "ringing" | "connected" | "ended";
                        call_id: string;
                        direction: "inbound" | "outbound";
                        duration?: number | undefined;
                        end_reason?: string | undefined;
                    };
                    from: string;
                }[] | undefined;
            };
            field: "messages";
        }[];
    }[];
}>;
export type WebhookEvent = z.infer<typeof WebhookEventSchema>;
export interface WebhookVerification {
    /**
     * Verify webhook signature from Kapso
     * @param signature - X-Hub-Signature-256 header value
     * @param body - Raw request body as string
     * @param secret - Webhook secret from Kapso dashboard
     * @returns true if signature is valid
     */
    verifySignature(signature: string, body: string, secret: string): boolean;
    /**
     * Parse and validate webhook event
     * @param body - Raw request body
     * @returns Validated WebhookEvent or throws ZodError
     */
    parseEvent(body: string): WebhookEvent;
}
export interface WebhookHandler {
    /**
     * Handle incoming webhook request
     * @param request - HTTP request
     * @returns HTTP response (always 200 OK for valid signatures)
     */
    handle(request: Request): Promise<Response>;
    /**
     * Handle webhook verification challenge (GET request)
     * @param request - HTTP request with hub.verify_token
     * @returns hub.challenge value or 403
     */
    verifyChallenge(request: Request): Response;
}
export interface ParsedTextMessage {
    type: "text";
    id: string;
    from: string;
    timestamp: Date;
    phoneNumberId: string;
    text: string;
    replyTo?: string;
    contact: {
        waId: string;
        name: string;
    };
}
export interface ParsedMediaMessage {
    type: "image" | "video" | "audio" | "document" | "sticker";
    id: string;
    from: string;
    timestamp: Date;
    phoneNumberId: string;
    mediaId: string;
    mimeType: string;
    caption?: string;
    filename?: string;
    contact: {
        waId: string;
        name: string;
    };
}
export interface ParsedLocationMessage {
    type: "location";
    id: string;
    from: string;
    timestamp: Date;
    phoneNumberId: string;
    latitude: number;
    longitude: number;
    name?: string;
    address?: string;
    contact: {
        waId: string;
        name: string;
    };
}
export interface ParsedInteractiveMessage {
    type: "interactive";
    id: string;
    from: string;
    timestamp: Date;
    phoneNumberId: string;
    interactiveType: "button_reply" | "list_reply" | "flow_reply";
    selectedId: string;
    selectedTitle: string;
    flowData?: Record<string, unknown>;
    contact: {
        waId: string;
        name: string;
    };
}
export interface ParsedCallEvent {
    type: "call";
    id: string;
    callId: string;
    from: string;
    timestamp: Date;
    phoneNumberId: string;
    status: "ringing" | "connected" | "ended";
    direction: "inbound" | "outbound";
    duration?: number;
    endReason?: string;
    contact: {
        waId: string;
        name: string;
    };
}
export interface ParsedStatusUpdate {
    type: "status";
    messageId: string;
    status: "sent" | "delivered" | "read" | "failed";
    timestamp: Date;
    recipientId: string;
    conversationId?: string;
    conversationExpiry?: Date;
    error?: {
        code: number;
        title: string;
        message?: string;
    };
}
export type ParsedWebhookEvent = ParsedTextMessage | ParsedMediaMessage | ParsedLocationMessage | ParsedInteractiveMessage | ParsedCallEvent | ParsedStatusUpdate;
//# sourceMappingURL=kapso-webhook.d.ts.map