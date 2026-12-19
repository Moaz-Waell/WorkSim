import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { initialsOf } from "@/components/ui/avatar";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { matchesOption } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { keyLabel } from "@/components/ui/kbd";
import { Switch } from "@/components/ui/switch";
import { SortableHeader, Table } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { TooltipProvider } from "@/components/ui/tooltip";
import { format } from "@/content/strings/format";

afterEach(cleanup);

describe("Button", () => {
  it("is a plain button, not a submit, by default", () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole("button")).toHaveProperty("type", "button");
  });

  it("keeps its label and ignores clicks while loading", () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" loading onClick={onClick}>
          Save
        </Button>
      </form>,
    );
    const button = screen.getByRole("button", { name: /Save/ });
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(button.getAttribute("aria-busy")).toBe("true");
    // Native "disabled" would drop the keyboard focus.
    expect(button).toHaveProperty("disabled", false);
  });

  it("stays focusable and explains itself when it is blocked for a reason", () => {
    const onClick = vi.fn();
    render(
      <TooltipProvider>
        <Button disabledReason="Run the tests first." onClick={onClick}>
          Submit PR
        </Button>
      </TooltipProvider>,
    );
    const button = screen.getByRole("button", { name: "Submit PR" });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button).toHaveProperty("disabled", false);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.focus(button);
    expect(screen.getByRole("tooltip").textContent).toBe(
      "Run the tests first.",
    );
  });

  it("keeps the same element, and its focus, when the reason goes away", () => {
    const button = (reason?: string) => (
      <TooltipProvider>
        <Button disabledReason={reason}>Submit PR</Button>
      </TooltipProvider>
    );
    const { rerender } = render(button("Run the tests first."));
    const blocked = screen.getByRole("button", { name: "Submit PR" });
    blocked.focus();
    rerender(button());
    expect(screen.getByRole("button", { name: "Submit PR" })).toBe(blocked);
    expect(document.activeElement).toBe(blocked);
    expect(blocked.hasAttribute("aria-disabled")).toBe(false);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("names an icon-only button", () => {
    render(
      <TooltipProvider>
        <IconButton label="Close" icon={<svg />} />
      </TooltipProvider>,
    );
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
  });
});

describe("Field", () => {
  it("ties the label, helper, error and counter to the control", () => {
    render(
      <Field
        label="Reason"
        helper="Your squad sees this."
        error="Add at least 20 characters."
        counter={{ value: 5, min: 20 }}
      >
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("Reason");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const description = input
      .getAttribute("aria-describedby")!
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent)
      .join(" ");
    expect(description).toContain("Your squad sees this.");
    expect(description).toContain("Add at least 20 characters.");
    expect(description).toContain("5 of at least 20 characters");
  });

  it("adds no description when there is none", () => {
    render(
      <Field label="Name">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("Name");
    expect(input.hasAttribute("aria-describedby")).toBe(false);
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });
});

describe("Checkbox and Switch", () => {
  it("toggles the checkbox from its label", () => {
    render(<Checkbox label="Email me" />);
    fireEvent.click(screen.getByText("Email me"));
    expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe(
      "true",
    );
  });

  it("says the switch state in words", () => {
    render(<Switch label="Portfolio" onLabel="Public" offLabel="Private" />);
    const toggle = screen.getByRole("switch", { name: "Portfolio" });
    expect(screen.getByText("Private")).toBeTruthy();
    fireEvent.click(toggle);
    expect(screen.getByText("Public")).toBeTruthy();
    expect(screen.queryByText("Private")).toBeNull();
  });
});

describe("ToggleGroup", () => {
  it("reads full names while showing short ones", () => {
    render(
      <ToggleGroup type="multiple" aria-label="Working days">
        <ToggleGroupItem value="mon" label="Monday">
          Mon
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    const item = screen.getByRole("button", { name: "Monday" });
    expect(item.querySelector("[aria-hidden]")?.textContent).toBe("Mon");
  });
});

describe("Table", () => {
  it("exposes the sort order and asks for the next one", () => {
    const onSort = vi.fn();
    const header = (sort: "ascending" | "descending" | "none") => (
      <Table caption="Users">
        <thead>
          <tr>
            <SortableHeader sort={sort} onSort={onSort}>
              Name
            </SortableHeader>
          </tr>
        </thead>
      </Table>
    );
    const { rerender } = render(header("none"));
    expect(screen.getByRole("columnheader").getAttribute("aria-sort")).toBe(
      "none",
    );
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    rerender(header("ascending"));
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    rerender(header("descending"));
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(onSort.mock.calls.flat()).toEqual([
      "ascending",
      "descending",
      "ascending",
    ]);
  });
});

describe("helpers", () => {
  it.each([
    ["Moaz Wael", "MW"],
    ["Ana Maria de Souza", "AS"],
    ["Cher", "C"],
    ["  ", ""],
    ["Élodie Ünal", "ÉÜ"],
  ])("takes initials from %j", (name, expected) => {
    expect(initialsOf(name)).toBe(expected);
  });

  it.each([
    ["mod", true, "⌘"],
    ["mod", false, "Ctrl"],
    ["alt", true, "⌥"],
    ["alt", false, "Alt"],
    ["K", false, "K"],
  ])("shows the key %s on a Mac=%s as %s", (key, mac, expected) => {
    expect(keyLabel(key, mac).text).toBe(expected);
  });

  it("fills placeholders in strings", () => {
    expect(format("{count} of {max}", { count: 3, max: 9 })).toBe("3 of 9");
    expect(() => format("{count}", {})).toThrow(/count/);
  });

  it.each([
    ["cairo", true],
    ["afr", true],
    ["africa cairo", true],
    ["EGYPT", true],
    ["crio", false],
  ])("matches the search %j: %s", (search, expected) => {
    const option = {
      value: "Africa/Cairo",
      label: "Africa/Cairo",
      keywords: ["Egypt"],
    };
    expect(matchesOption(option, search)).toBe(expected);
  });
});
