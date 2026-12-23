import { computed, inject, onActivated, onBeforeUnmount, onDeactivated, provide, shallowRef, type ComputedRef, type InjectionKey, type ShallowRef } from "vue";
import type { J3FieldControl } from "../metadata/field";

// The form structure's context. J3Fieldset tells the fields inside that it is disabled; J3Field tells the field
// component inside it (J3TextField and the later fields) its id, describing line, invalid, required and disabled state,
// so that component wires its control and drops a second visible label. A field holding several controls gives its wiring
// to one of them, the first that is still there; the others stand alone with their own label (v1.38 ui.js J3TextField).

const fieldsetKey: InjectionKey<ComputedRef<boolean>> = Symbol("j3-fieldset");
interface FieldScope {
  control: ComputedRef<J3FieldControl>;
  /** The live controls, numbered and sorted in the order they were set up; the first one owns the field. */
  claims: ShallowRef<readonly number[]>;
  /** The number the next control gets. */
  next: number;
}
const fieldKey: InjectionKey<FieldScope | null> = Symbol("j3-field");
type OwnedControl = ComputedRef<J3FieldControl | undefined>;
const sharedKey: InjectionKey<{ scope: FieldScope; control: OwnedControl }> = Symbol("j3-field-shared");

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
  provide(fieldKey, control && { control, claims: shallowRef([]), next: 0 });
}

/**
 * The enclosing J3Field's control wiring, or null outside a field. Its value is undefined while another control owns the
 * field. A swap can set the new control up before the old one leaves, so the claim is live: it passes on as soon as the
 * owner unmounts or a KeepAlive puts it away. share is for a composite that hands the field to a control it draws itself:
 * both read the one claim.
 */
export function useField({ share = false } = {}): OwnedControl | null {
  const scope = inject(fieldKey, null);
  if (!scope) return null;
  const outer = inject(sharedKey, null);
  if (outer?.scope === scope) return outer.control;
  const { claims } = scope;
  const self = scope.next++;
  // Sorted, because Vue activates the controls of a kept-alive page last to first.
  const claim = () => { if (!claims.value.includes(self)) claims.value = [...claims.value, self].sort((a, b) => a - b); };
  const release = () => { claims.value = claims.value.filter(other => other !== self); };
  claim();
  onActivated(claim);
  onDeactivated(release);
  onBeforeUnmount(release);
  const control = computed(() => (claims.value[0] === self ? scope.control.value : undefined));
  if (share) provide(sharedKey, { scope, control });
  return control;
}
