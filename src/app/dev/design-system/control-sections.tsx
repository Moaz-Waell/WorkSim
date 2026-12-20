"use client";

import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr/MagnifyingGlass";
import { PlayIcon } from "@phosphor-icons/react/dist/ssr/Play";
import { useState, type ReactNode } from "react";

import { Button, IconButton } from "@/components/ui/button";
import type { ButtonSize, ButtonVariant } from "@/components/ui/button-styles";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { floatingStyles, optionStyles } from "@/components/ui/styles";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

import { Group, Section, ThemePair } from "./frame";
import { TIME_ZONES, TRACKS, WEEKDAYS } from "./specimens";

/** `data-force` shows a state without a pointer or keyboard, see globals.css. */
const FORCED = [
  { state: "default" },
  { state: "hover", "data-force": "hover" },
  { state: "focus-visible", "data-force": "focus" },
  { state: "active", "data-force": "hover active" },
];
/** Text fields have no separate pressed look. */
const FIELD_STATES = FORCED.slice(0, 3);

const VARIANTS: ButtonVariant[] = [
  "primary",
  "secondary",
  "ghost",
  "danger",
  "link",
];
const SIZES: ButtonSize[] = ["sm", "md", "lg"];

const BUTTON_STATES = [
  ...FORCED,
  { state: "disabled", disabled: true },
  { state: "loading", loading: true },
];

/** One row of states; on a narrow screen it wraps and the headings go away. */
function StateRow({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-3 items-center justify-items-start gap-x-1 gap-y-3 md:grid-cols-6">
      {children}
    </div>
  );
}

function StateHeadings() {
  return (
    <div className="hidden md:block">
      <StateRow>
        {BUTTON_STATES.map(({ state }) => (
          <span key={state} className="type-mono-sm text-ink-muted">
            {state.replace("-visible", "")}
          </span>
        ))}
      </StateRow>
    </div>
  );
}

function ButtonSection() {
  return (
    <Section id="button" title="Button">
      <ThemePair>
        {() => (
          <>
            <StateHeadings />
            {VARIANTS.map((variant) => (
              <Group key={variant} title={`${variant}: sm 28, md 32, lg 40`}>
                <div className="grid gap-3">
                  {SIZES.map((size) => (
                    <StateRow key={size}>
                      {BUTTON_STATES.map(({ state, ...props }) => (
                        <Button
                          key={state}
                          variant={variant}
                          size={size}
                          {...props}
                        >
                          Save
                        </Button>
                      ))}
                    </StateRow>
                  ))}
                </div>
              </Group>
            ))}
            <Group title="with an icon; blocked with a reason">
              <div className="flex flex-wrap gap-3">
                <Button icon={<PlayIcon weight="fill" />}>Run Tests</Button>
                <Button icon={<PlayIcon weight="fill" />} loading>
                  Run Tests
                </Button>
                <Button
                  variant="secondary"
                  disabledReason="Run the tests first. Submit PR needs a passing run."
                >
                  Submit PR
                </Button>
              </div>
            </Group>
            <Group title="icon-only: ghost, then secondary">
              <div className="grid gap-3">
                {(["ghost", "secondary"] as const).flatMap((variant) =>
                  SIZES.map((size) => (
                    <StateRow key={`${variant}-${size}`}>
                      {BUTTON_STATES.map(({ state, ...props }) => (
                        <IconButton
                          key={state}
                          label="Search"
                          icon={<MagnifyingGlassIcon />}
                          variant={variant}
                          size={size}
                          {...props}
                        />
                      ))}
                    </StateRow>
                  )),
                )}
              </div>
            </Group>
          </>
        )}
      </ThemePair>
    </Section>
  );
}

function FieldGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

function InputSection() {
  return (
    <Section id="input" title="Input and Textarea">
      <ThemePair>
        {() => (
          <>
            <FieldGrid>
              {FIELD_STATES.map(({ state, ...force }) => (
                <Field key={state} label={`Full name, ${state}`}>
                  <Input placeholder="Ana Souza" {...force} />
                </Field>
              ))}
              <Field label="Full name, disabled">
                <Input defaultValue="Ana Souza" disabled />
              </Field>
              <Field
                label="Email, invalid"
                error="This address has no @. Check the spelling."
              >
                <Input type="email" defaultValue="ana.example.com" />
              </Field>
              <Field
                label="Display name, lg"
                optional
                helper="Shown on your portfolio."
              >
                <Input size="lg" defaultValue="Ana" />
              </Field>
            </FieldGrid>
            <FieldGrid>
              {FIELD_STATES.map(({ state, ...force }) => (
                <Field key={state} label={`Reason, ${state}`}>
                  <Textarea placeholder="What is stopping you?" {...force} />
                </Field>
              ))}
              <Field label="Reason, disabled">
                <Textarea defaultValue="Waiting for the API key." disabled />
              </Field>
              <Field
                label="Reason, invalid"
                helper="Your squad sees this."
                error="The reason is too short. Add more detail."
                counter={{ value: 8, min: 20 }}
              >
                <Textarea defaultValue="Blocked." />
              </Field>
              <Field
                label="Commit message, lg"
                counter={{ value: 22, max: 72 }}
              >
                <Textarea size="lg" defaultValue="Fix the login redirect" />
              </Field>
            </FieldGrid>
          </>
        )}
      </ThemePair>
    </Section>
  );
}

/** A picture of an open list. `inert` keeps it out of the tab order. */
function OpenList({ search }: { search?: boolean }) {
  return (
    <div inert className={cn(floatingStyles, "max-w-64")}>
      {search && (
        <div className="p-2">
          <Input defaultValue="af" aria-label="Search" data-force="focus" />
        </div>
      )}
      <div className={cn("p-1", search && "border-t border-line")}>
        <div className={optionStyles}>Africa/Accra</div>
        <div className={optionStyles} data-force="hover">
          Africa/Algiers (hover)
        </div>
        <div
          className={cn(
            optionStyles,
            search && "outline-2 -outline-offset-2 outline-focus",
          )}
          data-selected="true"
          data-force={search ? undefined : "focus"}
        >
          Africa/Cairo (focused)
        </div>
        <div className={optionStyles} aria-disabled="true">
          Africa/Harare (disabled)
        </div>
      </div>
    </div>
  );
}

function SelectSection() {
  return (
    <Section id="select" title="Select">
      <ThemePair>
        {() => (
          <>
            <FieldGrid>
              {FIELD_STATES.map(({ state, ...force }) => (
                <Field key={state} label={`Track, ${state}`}>
                  <Select
                    options={TRACKS}
                    placeholder="Choose a track"
                    triggerProps={force}
                  />
                </Field>
              ))}
              <Field label="Track, disabled">
                <Select options={TRACKS} defaultValue="frontend" disabled />
              </Field>
              <Field
                label="Track, invalid"
                error="No track is selected. Choose one to continue."
              >
                <Select options={TRACKS} placeholder="Choose a track" />
              </Field>
              <Field label="Branch, lg, mono">
                <Select
                  options={[{ value: "main", label: "main@r42" }]}
                  defaultValue="main"
                  size="lg"
                  mono
                />
              </Field>
            </FieldGrid>
            <Group title="open list">
              <OpenList />
            </Group>
          </>
        )}
      </ThemePair>
    </Section>
  );
}

function TimeZonePicker({
  initial,
  ...props
}: {
  initial?: string;
  size?: "md" | "lg";
  mono?: boolean;
  disabled?: boolean;
  triggerProps?: { "data-force"?: string };
}) {
  const [value, setValue] = useState(initial);
  return (
    <Combobox
      options={TIME_ZONES}
      value={value}
      onValueChange={setValue}
      placeholder="Choose a time zone"
      {...props}
    />
  );
}

function ComboboxSection() {
  return (
    <Section id="combobox" title="Combobox">
      <ThemePair>
        {() => (
          <>
            <FieldGrid>
              {FIELD_STATES.map(({ state, ...force }) => (
                <Field key={state} label={`Time zone, ${state}`}>
                  <TimeZonePicker triggerProps={force} />
                </Field>
              ))}
              <Field label="Time zone, disabled">
                <TimeZonePicker initial="Africa/Cairo" disabled />
              </Field>
              <Field
                label="Time zone, invalid"
                error="No time zone is set. Choose yours to continue."
              >
                <TimeZonePicker />
              </Field>
              <Field label="Time zone, lg, mono">
                <TimeZonePicker initial="Africa/Cairo" size="lg" mono />
              </Field>
            </FieldGrid>
            <Group title="open list">
              <OpenList search />
            </Group>
          </>
        )}
      </ThemePair>
    </Section>
  );
}

function CheckboxSection() {
  return (
    <Section id="checkbox" title="Checkbox">
      <ThemePair>
        {() => (
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            {FORCED.map(({ state, ...force }) => (
              <Checkbox key={state} label={state} {...force} />
            ))}
            <Checkbox label="selected" defaultChecked />
            <Checkbox
              label="selected, focus"
              defaultChecked
              data-force="focus"
            />
            <Checkbox label="mixed" checked="indeterminate" />
            <Checkbox label="disabled" disabled />
            <Checkbox label="disabled, selected" disabled defaultChecked />
            <Checkbox label="invalid" aria-invalid />
          </div>
        )}
      </ThemePair>
    </Section>
  );
}

function SwitchSection() {
  return (
    <Section id="switch" title="Switch">
      <ThemePair>
        {() => (
          <div className="grid justify-items-start gap-3">
            <Switch label="Portfolio" onLabel="Public" offLabel="Private" />
            <Switch
              label="Portfolio, selected"
              onLabel="Public"
              offLabel="Private"
              defaultChecked
            />
            {FORCED.slice(1).flatMap(({ state, ...force }) => [
              <Switch key={state} label={state} {...force} />,
              <Switch
                key={`${state}-on`}
                label={`${state}, selected`}
                defaultChecked
                {...force}
              />,
            ])}
            <Switch label="disabled" disabled />
            <Switch label="disabled, selected" disabled defaultChecked />
          </div>
        )}
      </ThemePair>
    </Section>
  );
}

function ToggleGroupSection() {
  return (
    <Section id="toggle-group" title="Toggle group">
      <ThemePair>
        {() => (
          <>
            <Group title="several choices, with full day names for screen readers">
              <ToggleGroup
                type="multiple"
                aria-label="Working days"
                defaultValue={["mon", "tue"]}
              >
                {WEEKDAYS.map(({ value, short, full }) => (
                  <ToggleGroupItem key={value} value={value} label={full}>
                    {short}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Group>
            <Group title="one choice">
              <ToggleGroup type="single" aria-label="View" defaultValue="split">
                <ToggleGroupItem value="split">Split</ToggleGroupItem>
                <ToggleGroupItem value="unified">Unified</ToggleGroupItem>
                <ToggleGroupItem value="incremental">
                  Incremental
                </ToggleGroupItem>
              </ToggleGroup>
            </Group>
            <Group title="states">
              <ToggleGroup type="single" aria-label="States">
                {FORCED.slice(1).map(({ state, ...force }) => (
                  <ToggleGroupItem key={state} value={state} {...force}>
                    {state.replace("-visible", "")}
                  </ToggleGroupItem>
                ))}
                <ToggleGroupItem value="disabled" disabled>
                  disabled
                </ToggleGroupItem>
              </ToggleGroup>
            </Group>
          </>
        )}
      </ThemePair>
    </Section>
  );
}

function TabsSection() {
  return (
    <Section id="tabs" title="Tabs">
      <ThemePair>
        {() =>
          (["underline", "segmented"] as const).map((variant) => (
            <Group key={variant} title={variant}>
              <Tabs variant={variant} defaultValue="overview">
                <TabsList
                  aria-label={`Portfolio, ${variant}`}
                  className="flex-wrap"
                >
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="code" data-force="hover">
                    Hover
                  </TabsTrigger>
                  <TabsTrigger value="reviews" data-force="focus">
                    Focus
                  </TabsTrigger>
                  <TabsTrigger value="quality" disabled>
                    Disabled
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="overview">Closed sprints.</TabsContent>
                <TabsContent value="code">Merged pull requests.</TabsContent>
                <TabsContent value="reviews">Review rounds.</TabsContent>
              </Tabs>
            </Group>
          ))
        }
      </ThemePair>
    </Section>
  );
}

export function ControlSections() {
  return (
    <>
      <ButtonSection />
      <InputSection />
      <SelectSection />
      <ComboboxSection />
      <CheckboxSection />
      <SwitchSection />
      <ToggleGroupSection />
      <TabsSection />
    </>
  );
}
