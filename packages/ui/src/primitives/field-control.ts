import { computed, onBeforeUnmount, onMounted, useAttrs, useId, warn, type ComputedRef } from "vue";
import { useField } from "./field";

// The wiring every C1 field control shares (J3TextField, J3Textarea and the later fields). Inside a J3Field the control
// takes the field's id, describing line, invalid, required and disabled state (useField) and drops its own visible
// label; alone it keeps its own label and error line. Either way its own error marks it invalid and describes it.
// Only one control owns a field, as in v1.38 (where the field's own control is the one whose id it holds): the first
// field control set up under it claims it, and any other control under the same field is wired as if alone, so two
// controls never share the field's id. Setup runs in source order on the server and in the browser alike, so the
// same control claims the field on both sides of hydration.
const claims = new WeakMap<object, symbol>();

/** The enclosing J3Field's wiring if this control is the first to claim it, else null. */
function useOwnedField() {
  const field = useField();
  if (!field || claims.has(field)) return null;
  const claim = Symbol("j3-field-claim");
  claims.set(field, claim);
  // Released before the control leaves, not after: a control swapped for another in one render (v-if/v-else, a new
  // key) unmounts before its successor sets up, so the successor can claim the field.
  onBeforeUnmount(() => {
    if (claims.get(field) === claim) claims.delete(field);
  });
  return field;
}

interface ControlProps {
  label?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
}

export interface FieldControlWiring {
  /** True when it owns the enclosing J3Field: the field draws the label, so the control drops its own. */
  inField: boolean;
  /** The input's id: the field's, an id attribute, else a server-stable useId. */
  id: string;
  /** The enclosing J3Field's label id when the control owns the field. */
  labelId: string | undefined;
  /** The control's own error line's id. */
  errorId: string;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
}

export function useFieldControl(props: ControlProps, name: string): ComputedRef<FieldControlWiring> {
  const field = useOwnedField();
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
      errorId,
      describedBy,
      invalid: Boolean(props.error) || Boolean(scope?.invalid),
      required: Boolean(props.required) || Boolean(scope?.required),
      disabled: Boolean(props.disabled) || Boolean(scope?.disabled),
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
