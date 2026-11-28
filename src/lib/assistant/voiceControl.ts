import {
  CommandMatchOption,
  ExtractedCommandEntities,
  StructuredCommand,
} from './commandSchema';

export interface ActiveCardSnapshot {
  id: string;
  status: 'pending_confirmation' | 'clarification' | 'confirmed' | 'cancelled' | 'error';
  command: StructuredCommand;
}

export type VoiceControlDirective =
  | { type: 'confirm'; targetIds: string[] }
  | { type: 'cancel'; targetIds: string[] }
  | { type: 'select_option'; cardId: string; option: CommandMatchOption }
  | {
      type: 'edit';
      cardId: string;
      field: keyof ExtractedCommandEntities;
      value: number | string;
    };

function extractOrdinalIndex(lower: string, maxLen: number): number | null {
  if (maxLen <= 0) return null;
  if (/\b(1st|first|one|1|pehla|pahela|pehle)\b/.test(lower)) return 0;
  if (/\b(2nd|second|two|2|dusra|doosra|beeja)\b/.test(lower) && maxLen >= 2) return 1;
  if (/\b(3rd|third|three|3|teesra|trija)\b/.test(lower) && maxLen >= 3) return 2;
  if (/\b(4th|fourth|four|4|chautha)\b/.test(lower) && maxLen >= 4) return 3;
  return null;
}

/**
 * Interprets spoken replies meant to control active Confirmation / Clarification UI cards
 * without forcing the user to tap buttons.
 */
export function interpretVoiceControlReply(
  text: string,
  pendingCards: ActiveCardSnapshot[],
  clarificationCards: ActiveCardSnapshot[]
): VoiceControlDirective | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const lower = trimmed
    .toLowerCase()
    .replace(/[.,!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Do not hijack full new business commands unless clearly a confirmation/edit/cancel utterance
  const looksLikeNewTransactionCommand =
    /\b(rupaye|rupaya|sale|bikri|expense|kharch|bill|stock|packets?|bik\s+gaye|udhaar\s+diye|udhaar\s+add|paid\s+me|paied\s+me|aa\s+gaye)\b/.test(
      lower
    ) && !/\b(confirm|cancel|change|update|make\s+it|edit)\b/.test(lower);

  if (pendingCards.length > 0 && !looksLikeNewTransactionCommand) {
    // 1. Voice Edit on active confirmation card ("change amount to 2000", "make it UPI")
    const editPaymentMatch = lower.match(/\b(?:make\s+it|change\s+(?:mode|method|payment)?\s*(?:to)?|use)\s+(cash|upi|credit|udhaar|udhar)\b/);
    if (editPaymentMatch) {
      const mapped =
        editPaymentMatch[1] === 'udhaar' || editPaymentMatch[1] === 'udhar'
          ? 'credit'
          : editPaymentMatch[1];
      return {
        type: 'edit',
        cardId: pendingCards[0].id,
        field: 'payment_method',
        value: mapped,
      };
    }

    const editAmtMatch = lower.match(
      /\b(?:change|edit|set|make|update)\s+(?:the\s+)?(?:amount|it|value|price)?\s*(?:to|as|is|=)?\s*(\d+(?:\.\d+)?)\b/
    );
    if (editAmtMatch) {
      return {
        type: 'edit',
        cardId: pendingCards[0].id,
        field: 'amount',
        value: Number(editAmtMatch[1]),
      };
    }

    // 2. Voice Confirm ("yes I confirm it", "yes", "confirm", "haan kar do", "ok", "save it", etc.)
    const isConfirmPhrase =
      /^(yes|yep|yeah|ok|okay|sure|confirm|confirmed|approve|approved|done|save|proceed|go\s+ahead|haan|ha|haanji|haan\s+ji|barabar|theek\s+hai|thik\s+hai|sahi\s+hai|pakka|kar\s+do|kardo)$/.test(
        lower
      ) ||
      /\b(yes\s+(?:i\s+)?confirm|confirm\s+(?:it|this|all|karo|kar\s*do|please)|haan\s+kar\s*do|ha\s+kar\s*do|save\s+(?:it|karo|kar\s*do)|approve\s+(?:it|this)|go\s+ahead|do\s+it)\b/.test(
        lower
      );

    if (isConfirmPhrase) {
      const idx = extractOrdinalIndex(lower, pendingCards.length);
      if (idx !== null) {
        return { type: 'confirm', targetIds: [pendingCards[idx].id] };
      }
      return { type: 'confirm', targetIds: pendingCards.map((c) => c.id) };
    }

    // 3. Voice Cancel ("no", "cancel", "cancel it", "nahi", "mat karo", "don't save", "chhodo", "stop")
    const isCancelPhrase =
      /^(no|nope|cancel|cancelled|reject|rejected|abort|dismiss|stop|nahi|na|mat\s+karo|rehne\s+do|chhodo|ruko)$/.test(
        lower
      ) ||
      /\b(cancel\s+(?:it|this|all|karo|kar\s*do)|don'?t\s+(?:save|confirm|do)|do\s+not\s+(?:save|confirm)|nahi\s+karna|mat\s+karo|rehne\s+do)\b/.test(
        lower
      );

    if (isCancelPhrase) {
      const idx = extractOrdinalIndex(lower, pendingCards.length);
      if (idx !== null) {
        return { type: 'cancel', targetIds: [pendingCards[idx].id] };
      }
      return { type: 'cancel', targetIds: pendingCards.map((c) => c.id) };
    }
  }

  // 4. Voice Selection / Dismiss on active Clarification card options
  if (clarificationCards.length > 0 && !looksLikeNewTransactionCommand) {
    const card = clarificationCards[0];
    const opts = card.command.clarification_options || [];

    if (/^(cancel|dismiss|skip|nevermind|rehne\s+do|chhodo)$/.test(lower)) {
      return { type: 'cancel', targetIds: [card.id] };
    }

    if (opts.length > 0) {
      const ord = extractOrdinalIndex(lower, opts.length);
      if (ord !== null && /\b(option|number|choice|select|choose|pick|first|second|third|pehla|dusra)\b/.test(lower)) {
        return { type: 'select_option', cardId: card.id, option: opts[ord] };
      }

      // Fuzzy match option label (only when spoken text cleanly matches one option uniquely)
      const matched = opts.filter((o) => {
        const lbl = o.label.toLowerCase();
        return lbl.includes(lower) || lower.split(' ').some((w) => w.length >= 4 && lbl.includes(w));
      });
      if (matched.length === 1) {
        return { type: 'select_option', cardId: card.id, option: matched[0] };
      }
    }
  }

  return null;
}
