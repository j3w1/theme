import { computed, onMounted, useAttrs, useId, warn, type ComputedRef } from "vue";
import { useField, useFieldsetDisabled } from "./field";

// The wiring every C1 field control shares (J3TextField, J3Textarea and the later fields). Inside a J3Field the control
// takes the field's id, describing line, invalid, required and disabled state (useField) and drops its own visible
// label; alone it keeps its own label and error line. Either way its own error marks it invalid and describes it.
// One control per J3Field is the supported use: every field control under a J3Field takes its wiring, so a control
// swapped for another in any order (v-if/v-else, sibling v-ifs, a new key) is wired as soon as it sets up. Giving one
// owner to a field that holds two controls at once is #224.

interface ControlProps {
  label?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
}

export interface FieldControlWiring {
  /** True inside a J3Field: the field draws the label, so the control drops its own. */
  inField: boolean;
  /** The input's id: the field's, an id attribute, else a server-stable useId. */
  id: string;
  /** The enclosing J3Field's label id, inside a J3Field. */
  labelId: string | undefined;
  /** The action names itself first, then the same label or label references as the input. */
  action(part: string, verb: string): { id: string; "aria-label": string; "aria-labelledby"?: string };
  /** The control's own error line's id. */
  errorId: string;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
}

export function useFieldControl(props: ControlProps, name: string): ComputedRef<FieldControlWiring> {
  const field = useField();
  const fieldsetDisabled = useFieldsetDisabled();
  const attrs = useAttrs();
  const own = useId();
  // A control alone needs a name: development builds warn after mount, when the attributes it was given are known.
  onMounted(() => {
    if (!field && !props.label && !attrs["aria-label"] && !attrs["aria-labelledby"]) {
      warn(`${name}: give it a label, an aria-label or aria-labelledby, or put it in a J3Field, so it has an accessible name.`);
    }
  });
  return computed(() => {
    const scope = field?.value;
    const id = scope?.id ?? (typeof attrs.id === "string" && attrs.id ? attrs.id : own);
    const errorId = `${id}-error`;
    const describedBy = [scope?.describedBy, props.error ? errorId : undefined, attrs["aria-describedby"]]
      .filter(Boolean).join(" ") || undefined;
    return {
      inField: Boolean(scope),
      id,
      labelId: scope?.labelId,
      action(part, verb) {
        const actionId = `${id}-${part}`;
        const label = attrs["aria-label"];
        const refs = attrs["aria-labelledby"] || (!label && scope?.labelId);
        return {
          id: actionId,
          "aria-label": refs ? verb : `${verb} ${label || props.label || ""}`.trim(),
          "aria-labelledby": refs ? `${actionId} ${refs}` : undefined,
        };
      },
      errorId,
      describedBy,
      invalid: Boolean(props.error) || Boolean(scope?.invalid),
      required: Boolean(props.required) || Boolean(scope?.required),
      disabled: Boolean(props.disabled) || Boolean(scope?.disabled) || fieldsetDisabled.value,
    };
  });
}

/** The attributes a field's root keeps (class and style); every other attribute goes to the native control. */
export function useControlAttrs() {
  const attrs = useAttrs();
  return {
    root: computed(() => ({ class: attrs.class, style: attrs.style })),
    control: computed(() => {
      const { class: _class, style: _style, id: _id, "aria-describedby": _described, ...rest } = attrs;
      void _class; void _style; void _id; void _described;
      return rest;
    }),
  };
}
