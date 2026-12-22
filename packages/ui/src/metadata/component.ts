type Prop<Value, Required extends boolean> = {
  type: string;
  required: Required;
} & (
  | { default?: Value; inherits?: never; fallback?: never }
  | { default?: never; inherits: true; fallback: NonNullable<Value> }
);

type ParameterLabels<Parameters> = {
  readonly [Index in keyof Parameters]: string;
};

type ParametersOf<Member> = Member extends (...args: infer Args) => unknown ? Args : readonly [];

type SlotFields<Slots> = keyof Slots extends never ? Record<string, never> : {
  [Name in keyof Slots]-?: { props: ParameterLabels<ParametersOf<NonNullable<Slots[Name]>>> };
};

type EventFields<Events> = keyof Events extends never ? Record<string, never> : {
  [Name in keyof Events]-?: { payload: ParameterLabels<Events[Name]> };
};

type MethodFields<Methods> = keyof Methods extends never ? Record<string, never> : {
  [Name in keyof Methods]-?: Methods[Name] extends (...args: infer Args) => unknown
    ? {
        parameters: ParameterLabels<Args>;
        returns: string;
      }
    : {
        parameters: readonly [`readonly property${string}`];
        returns: string;
      };
};

export type ComponentMetadata<Props, Slots, Events, Methods = Record<never, never>> = {
  props: {
    [Name in keyof Props]-?: Prop<Props[Name], {} extends Pick<Props, Name> ? false : true>;
  };
  slots: SlotFields<Slots>;
  events: EventFields<Events>;
  methods: MethodFields<Methods>;
};
