import { computed, inject, provide, type ComputedRef, type InjectionKey } from "vue";
import type { J3FieldControl } from "../metadata/field";

// The form structure's context. J3Fieldset tells the fields inside that it is disabled; J3Field tells the field
// component inside it (J3TextField and the later fields) its id, describing line, invalid, required and disabled state,
// so that component wires its control and drops a second visible label.

const fieldsetKey: InjectionKey<ComputedRef<boolean>> = Symbol("j3-fieldset");
const fieldKey: InjectionKey<ComputedRef<J3FieldControl>> = Symbol("j3-field");

/** Provides a fieldset's disabled state, merged with an enclosing fieldset's, and returns it. */
export function provideFieldset(disabled: () => boolean): ComputedRef<boolean> {
  const outer = inject(fieldsetKey, null);
  const merged = computed(() => disabled() || Boolean(outer?.value));
  provide(fieldsetKey, merged);
  return merged;
}

/** True while an enclosing J3Fieldset is disabled. */
export function useFieldsetDisabled(): ComputedRef<boolean> {
  const outer = inject(fieldsetKey, null);
  return computed(() => Boolean(outer?.value));
}

export function provideField(control: ComputedRef<J3FieldControl> | null): void {
  provide(fieldKey, control as ComputedRef<J3FieldControl>);
}

/** The enclosing J3Field's control wiring, or null outside a field. */
export function useField(): ComputedRef<J3FieldControl> | null {
  return inject(fieldKey, null);
}
