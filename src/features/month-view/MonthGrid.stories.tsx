import type { Meta, StoryObj } from "@storybook/react-vite";
import { Profiler, useState, type ReactNode } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";
import { setDate } from "@/app";
import { NowProvider } from "@/app/clock";
import { STORY_NOW } from "@/data/story-fixture";
import { CalendarStoryFrame } from "@/app/shell/CalendarStoryFrame";
import {
  bootScenario,
  DESKTOP,
  setViewport,
  storyHistory,
} from "@/app/shell/story-helpers";
import {
  emptyWeek,
  fullMonth,
  noProjects,
  pausedStint,
  runningStint,
} from "@/data/fixtures/scenarios";
import { createItem } from "@/data";
import { MonthGrid } from "./MonthGrid";

const meta = {
  title: "Features/Month view",
  component: MonthGrid,
  parameters: { layout: "fullscreen" },
  loaders: [bootScenario(fullMonth, "?view=month")],
  args: { onOpenItem: fn(), onEmptyClick: fn() },
  decorators: [
    (Story) => (
      <CalendarStoryFrame>
        <Story />
      </CalendarStoryFrame>
    ),
  ],
  beforeEach: async () => {
    await setViewport(DESKTOP.width, DESKTOP.height);
  },
} satisfies Meta<typeof MonthGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

const cells = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="gridcell"]'));
const cell = (date: string) =>
  document.querySelector<HTMLElement>(`[data-day="${date}"]`) as HTMLElement;
const rowsIn = (card: HTMLElement) => card.querySelectorAll("li").length;
const tabStops = () =>
  cells().filter((element) => element.getAttribute("tabindex") === "0");
const lastEntry = () => storyHistory().entries().list.at(-1);

/** The first card whose last slot is a `+N items` button. */
const busyCard = () =>
  cells().find(
    (element) => element.querySelector("[data-more]") !== null,
  ) as HTMLElement;

export const FullMonth: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("grid", { name: "December 2026" }),
    ).toBeVisible();
    await expect(canvas.getAllByRole("row")).toHaveLength(5);
    await expect(cells()).toHaveLength(35);
    // Monday 30 November to Sunday 3 January, today marked, the other months' days greyed.
    await expect(cells()[0]).toHaveAttribute("data-day", "2026-11-30");
    await expect(cells()[34]).toHaveAttribute("data-day", "2027-01-03");
    await expect(cell("2026-12-16")).toHaveAttribute("aria-current", "date");
    await expect(cell("2026-11-30")).toHaveClass("bg-subtle");
    await expect(cell("2026-12-02")).toHaveClass("bg-background");
    await expect(tabStops()).toHaveLength(1);
    await expect(tabStops()[0]).toBe(cell("2026-12-16"));
  },
};

export const SlotsAndMore: Story = {
  play: async ({ canvas }) => {
    const card = busyCard();
    const more = card.querySelector("[data-more]") as HTMLElement;
    const total = Number(
      /(\d+) items/.exec(card.getAttribute("aria-label") ?? "")?.[1],
    );
    // 5 rows of 153.6 design px hold 5 slots: four items and `+N items`, N = count - 4.
    await expect(rowsIn(card)).toBe(5);
    await expect(more).toHaveTextContent(`+${total - 4} items`);
    await expect(more).toHaveAccessibleName(/^Show all \d+ items on /);
    await expect(
      canvas.getAllByRole("gridcell").every((c) => rowsIn(c) <= 5),
    ).toBe(true);
  },
};

export const SixRowMonth: Story = {
  loaders: [bootScenario(fullMonth, "?view=month&date=2026-08-15")],
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("row")).toHaveLength(6);
    await expect(
      canvas.getByRole("grid", { name: "August 2026" }),
    ).toBeVisible();
    const scroller = canvas.getByRole("grid");
    // Six rows of 140 design px still fit 880 px: nothing scrolls.
    await expect(scroller.scrollHeight).toBeLessThanOrEqual(
      scroller.clientHeight + 1,
    );
    await expect(cells().every((c) => rowsIn(c) <= 4)).toBe(true);
  },
};

export const FourRowMonth: Story = {
  loaders: [bootScenario(fullMonth, "?view=month&date=2027-02-10")],
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("row")).toHaveLength(4);
    await expect(cells()).toHaveLength(28);
  },
};

export const EmptyWeek: Story = {
  loaders: [bootScenario(emptyWeek, "?view=month")],
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("gridcell", { name: "Monday 14 December, no items" }),
    ).toBeVisible();
  },
};

export const NoProjects: Story = {
  loaders: [bootScenario(noProjects, "?view=month")],
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", {
        name: /, (Product|Research|Writing|Home)$/,
      }),
    ).toBeNull();
  },
};

export const RunningStint: Story = {
  loaders: [bootScenario(runningStint, "?view=month")],
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", {
        name: /^Stint, .*from 10:05, running/,
      }),
    ).toBeVisible();
  },
};

export const ShortWindow: Story = {
  beforeEach: async () => {
    await setViewport(1440, 420);
  },
  play: async ({ canvas }) => {
    const scroller = canvas.getByRole("grid");
    await waitFor(() =>
      expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight),
    );
    await expect(cells().every((c) => rowsIn(c) <= 2)).toBe(true);
    await expect(
      Math.round(cell("2026-12-02").getBoundingClientRect().height),
    ).toBe(86);
    await expect(scroller.scrollWidth).toBeLessThanOrEqual(
      scroller.clientWidth,
    );
  },
};

export const NarrowWithPlanOpen: Story = {
  loaders: [bootScenario(fullMonth, "?view=month&panel=plan")],
  play: async ({ canvas }) => {
    if (!(await setViewport(768, 880))) return;
    const scroller = canvas.getByRole("grid");
    await waitFor(() =>
      expect(scroller.scrollWidth).toBeLessThanOrEqual(scroller.clientWidth),
    );
  },
};

export const DayPopoverOpen: Story = {
  play: async ({ args, userEvent }) => {
    const card = busyCard();
    const more = card.querySelector("[data-more]") as HTMLElement;
    await userEvent.click(more);
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog).toBeVisible());
    await expect(card).toHaveAttribute("aria-expanded", "true");
    const rows =
      dialog.querySelectorAll<HTMLButtonElement>("button[data-item]");
    await expect(rows.length).toBeGreaterThan(5);
    await expect(rows[0]).toHaveFocus();
    await expect(dialog).toHaveTextContent(/\d\d:\d\d/);
    // ↓ moves between rows; ← and → do nothing and are not prevented.
    await userEvent.keyboard("{ArrowDown}");
    await expect(rows[1]).toHaveFocus();
    const left = new KeyboardEvent("keydown", {
      key: "ArrowLeft",
      bubbles: true,
      cancelable: true,
    });
    rows[1].dispatchEvent(left);
    await expect(left.defaultPrevented).toBe(false);
    await expect(storyHistory().entries().list.length).toBe(1);
    // Letter shortcuts do not fire while it is open.
    await userEvent.keyboard("w");
    await expect(lastEntry()).not.toContain("view=week");
    // An item click selects it, calls the seam once and closes the popover, so the item's popup can sit by the card.
    await userEvent.click(rows[1]);
    await expect(args.onOpenItem).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const anchor = (args.onOpenItem as ReturnType<typeof fn>).mock.calls[0][2];
    await expect(anchor()).toBe(card);
    // Opened again, Escape closes it, focus returns to the day card and the selection stays.
    await userEvent.click(more);
    await screen.findByRole("dialog");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(card).toHaveFocus();
  },
};

export const DayPopoverToggle: Story = {
  play: async ({ userEvent }) => {
    const more = busyCard().querySelector("[data-more]") as HTMLElement;
    await userEvent.click(more);
    await screen.findByRole("dialog");
    await userEvent.click(more);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
};

export const DayPopoverEmptyDay: Story = {
  loaders: [bootScenario(emptyWeek, "?view=month")],
  play: async ({ userEvent }) => {
    cell("2026-12-16").focus();
    await userEvent.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog", {
      name: "Wednesday 16 December",
    });
    await expect(dialog).toHaveTextContent("Nothing on this day");
    await expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  },
};

export const KeyboardWalk: Story = {
  play: async ({ userEvent }) => {
    await userEvent.tab();
    await expect(document.activeElement).toBe(cell("2026-12-16"));
    await userEvent.keyboard("{ArrowRight}");
    await expect(document.activeElement).toBe(cell("2026-12-17"));
    await userEvent.keyboard("{ArrowDown}");
    await expect(document.activeElement).toBe(cell("2026-12-24"));
    await userEvent.keyboard("{Home}");
    await expect(document.activeElement).toBe(cell("2026-12-21"));
    await userEvent.keyboard("{End}");
    await expect(document.activeElement).toBe(cell("2026-12-27"));
    // Arrow keys inside the month replace the history entry instead of adding one.
    await expect(storyHistory().entries().list).toHaveLength(1);
    await expect(tabStops()).toHaveLength(1);
    // Alt+Left is the browser's, so the grid leaves it alone.
    const alt = new KeyboardEvent("keydown", {
      key: "ArrowLeft",
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.activeElement?.dispatchEvent(alt);
    await expect(alt.defaultPrevented).toBe(false);
  },
};

export const MonthEdge: Story = {
  loaders: [bootScenario(fullMonth, "?view=month&date=2026-12-31")],
  play: async ({ canvas, userEvent }) => {
    cell("2026-12-31").focus();
    // A held key stops at the month's edge.
    const held = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      repeat: true,
      bubbles: true,
      cancelable: true,
    });
    document.activeElement?.dispatchEvent(held);
    await expect(held.defaultPrevented).toBe(true);
    await expect(
      canvas.getByRole("grid", { name: "December 2026" }),
    ).toBeVisible();
    await userEvent.keyboard("{ArrowRight}");
    await expect(
      await canvas.findByRole("grid", { name: "January 2027" }),
    ).toBeVisible();
    await waitFor(() =>
      expect(document.activeElement).toBe(cell("2027-01-01")),
    );
    await userEvent.keyboard("t");
    await expect(
      await canvas.findByRole("grid", { name: "December 2026" }),
    ).toBeVisible();
    await waitFor(() =>
      expect(document.activeElement).toBe(cell("2026-12-16")),
    );
  },
};

export const GreyedDays: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const greyed = cell("2026-11-30");
    const item = greyed.querySelector<HTMLElement>("button[data-item]");
    if (item === null) throw new Error("The greyed day has no item");
    await userEvent.click(item);
    await expect(item).toHaveAttribute("aria-current", "true");
    await expect(args.onOpenItem).toHaveBeenCalledTimes(1);
    await expect(
      canvas.getByRole("grid", { name: "December 2026" }),
    ).toBeVisible();
    // Empty space on a greyed card does nothing.
    await userEvent.click(greyed.firstElementChild as HTMLElement);
    await expect(args.onEmptyClick).not.toHaveBeenCalled();
    await expect(
      canvas.getByRole("grid", { name: "December 2026" }),
    ).toBeVisible();
  },
};

export const SelectionAndEmptyClick: Story = {
  loaders: [bootScenario(fullMonth, "?view=month&panel=plan")],
  play: async ({ args, canvas, userEvent }) => {
    const item = cell("2026-12-02").querySelector<HTMLElement>(
      "button[data-item]",
    ) as HTMLElement;
    await userEvent.click(item);
    await expect(item).toHaveAttribute("aria-current", "true");
    await expect(item).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await expect(item).not.toHaveAttribute("aria-current");
    await expect(
      canvas.getByRole("complementary", { name: "Plan" }),
    ).toBeVisible();
    await userEvent.click(cell("2026-12-03").firstElementChild as HTMLElement);
    await expect(args.onEmptyClick).toHaveBeenCalledTimes(1);
    const [request] = (args.onEmptyClick as ReturnType<typeof fn>).mock
      .calls[0] as [{ date: string; minute: number }];
    await expect(request.date).toBe("2026-12-03");
    await expect(request.minute % 15).toBe(0);
    await expect(tabStops()[0]).toBe(cell("2026-12-03"));
  },
};

const onRender = fn();

/** Replaces the frame's fixed clock with one a button can move on by a minute, and counts the month's commits. */
function TickHarness({ children }: { readonly children: ReactNode }) {
  const [now, setNow] = useState(STORY_NOW);
  return (
    <NowProvider now={now}>
      <Profiler id="month" onRender={onRender}>
        {children}
      </Profiler>
      <button
        type="button"
        data-tick=""
        onClick={() => setNow(new Date(now.getTime() + 60_000))}
      >
        tick
      </button>
    </NowProvider>
  );
}

/** covers: AC-11 */
export const MinuteTickRendersNothing: Story = {
  decorators: [
    (Story) => (
      <TickHarness>
        <Story />
      </TickHarness>
    ),
  ],
  play: async ({ userEvent }) => {
    await waitFor(() => expect(cells()).toHaveLength(35));
    onRender.mockClear();
    await userEvent.click(document.querySelector("[data-tick]") as HTMLElement);
    await new Promise((resolve) => setTimeout(resolve, 50));
    await expect(onRender).not.toHaveBeenCalled();
    // A move of one day does render the month, so the counter is proven to count.
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(onRender).toHaveBeenCalled());
  },
};

/** covers: AC-9 */
export const AccessibleNames: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole("gridcell", {
        name: "Wednesday 16 December, today, 13 items",
      }),
    ).toHaveAttribute("aria-current", "date");
    await expect(
      canvas.getByRole("gridcell", { name: "Monday 30 November, 3 items" }),
    ).toBeVisible();
    await expect(cells().every((c) => !c.hasAttribute("aria-selected"))).toBe(
      true,
    );
    await expect(
      cells().every((c) => c.getAttribute("aria-haspopup") === "dialog"),
    ).toBe(true);
    await expect(
      cells().filter((c) => c.getAttribute("aria-expanded") === "true"),
    ).toHaveLength(0);
    const more = busyCard().querySelector("[data-more]") as HTMLElement;
    await userEvent.click(more);
    const dialog = await screen.findByRole("dialog");
    await expect(dialog).toHaveAccessibleName(/^\w+ \d+ \w+$/);
    await expect(
      cells().filter((c) => c.getAttribute("aria-expanded") === "true"),
    ).toHaveLength(1);
  },
};

/** covers: AC-5, AC-6 */
export const OutsideClickClosesThenActs: Story = {
  play: async ({ args, userEvent }) => {
    const more = busyCard().querySelector("[data-more]") as HTMLElement;
    await userEvent.click(more);
    await screen.findByRole("dialog");
    const other = cell("2026-12-02").querySelector<HTMLElement>(
      "button[data-item]",
    ) as HTMLElement;
    await userEvent.click(other);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(other).toHaveAttribute("aria-current", "true");
    await expect(args.onOpenItem).toHaveBeenCalledTimes(1);
  },
};

/** AC-5: a popover closed by a change of day stays closed when the view comes back to its date. */
export const ClosedPopoverStaysClosed: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(busyCard().querySelector("[data-more]") as HTMLElement);
    await screen.findByRole("dialog");
    // The date moves with no outside press to close the popover first, as happens when a real click lands before
    // Radix reports the press.
    setDate("2026-12-22");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    setDate("2026-12-16");
    await waitFor(() => expect(cell("2026-12-16")).toHaveAttribute("tabindex", "0"));
    await new Promise((resolve) => setTimeout(resolve, 300));
    await expect(screen.queryByRole("dialog")).toBeNull();
  },
};

/** covers: AC-7 */
export const PageDownStepsAMonth: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard("{PageDown}");
    await expect(
      await canvas.findByRole("grid", { name: "January 2027" }),
    ).toBeVisible();
    await waitFor(() =>
      expect(document.activeElement).toBe(cell("2027-01-16")),
    );
    await expect(tabStops()).toHaveLength(1);
    await userEvent.keyboard("{PageUp}");
    await expect(
      await canvas.findByRole("grid", { name: "December 2026" }),
    ).toBeVisible();
    // A month step adds a history entry, so Back returns to the old month (AC-8).
    await expect(storyHistory().entries().list.length).toBeGreaterThan(1);
  },
};

const loadedId = (loaded: unknown) => (loaded as { id: string }).id;

/** Spec 0009 AC-6: a new item that fits its card is selected, focused, opened once, and its day is the view's date. */
export const RevealsNewItem: Story = {
  loaders: [
    bootScenario(emptyWeek, "?view=month"),
    () => ({ id: createItem("event", "2026-12-17", 630) }),
  ],
  render: (args, { loaded }) => (
    <MonthGrid {...args} reveal={{ date: "2026-12-17", id: loadedId(loaded) }} />
  ),
  args: { onRevealed: fn() },
  play: async ({ args, canvas, loaded }) => {
    const item = await canvas.findByRole("button", {
      name: "Event, untitled, 10:30 to 11:30",
    });
    await waitFor(() => expect(item).toHaveFocus());
    await expect(item).toHaveAttribute("aria-current", "true");
    await expect(tabStops()[0]).toBe(cell("2026-12-17"));
    await expect(args.onOpenItem).toHaveBeenCalledTimes(1);
    await expect(args.onOpenItem).toHaveBeenCalledWith(
      "2026-12-17",
      loadedId(loaded),
      expect.any(Function),
    );
    await expect(args.onRevealed).toHaveBeenCalledTimes(1);
  },
};

/** Spec 0009 AC-6: a new item past the rows a full card shows is counted in `+N items`; focus goes to the day card. */
export const RevealsIntoMore: Story = {
  loaders: [
    bootScenario(fullMonth, "?view=month"),
    () => ({ id: createItem("note", "2026-12-10", 1425) }),
  ],
  render: (args, { loaded }) => (
    <MonthGrid {...args} reveal={{ date: "2026-12-10", id: loadedId(loaded) }} />
  ),
  args: { onRevealed: fn() },
  play: async ({ args }) => {
    await waitFor(() => expect(cell("2026-12-10")).toHaveFocus());
    await expect(cell("2026-12-10").querySelector("[data-more]")).not.toBeNull();
    await expect(args.onOpenItem).toHaveBeenCalledTimes(1);
    await expect(args.onRevealed).toHaveBeenCalledTimes(1);
  },
};

const liveRow = () =>
  document.querySelector<HTMLElement>(
    '[data-day="2026-12-16"] [data-item="stint-running"]',
  ) as HTMLElement;

/** Spec 0011 AC-4, AC-6: the running Stint's row is black, and its name leaves out the focused time. */
export const RunningStintRow: Story = {
  loaders: [bootScenario(runningStint, "?view=month")],
  play: async () => {
    await waitFor(() => expect(liveRow()).not.toBeNull());
    await expect(liveRow()).toHaveClass("bg-inverse");
    await expect(liveRow()).toHaveAccessibleName(
      "Stint, Draft the onboarding copy, from 10:05, running, 1 of 3 tasks done, Product",
    );
  },
};

/** Spec 0011 AC-4: the paused Stint's row is gray with `(paused)` before its name. */
export const PausedStintRow: Story = {
  loaders: [bootScenario(pausedStint, "?view=month")],
  play: async () => {
    await waitFor(() => expect(liveRow()).not.toBeNull());
    await expect(liveRow()).toHaveClass("bg-muted");
    await expect(liveRow()).toHaveTextContent(
      "(paused) Draft the onboarding copy",
    );
    await expect(liveRow()).toHaveAccessibleName(/from 10:05, paused, /);
  },
};

/** Spec 0015 AC-9: a row dragged to another card changes only its day, and the card shows the ring while it is the target. */
export const DragRowToAnotherCard: Story = {
  play: async ({ args, canvasElement, userEvent }) => {
    const row = await waitFor(() => {
      const found = canvasElement.querySelector<HTMLElement>('[data-day="2026-12-15"] [data-item][data-movable="true"]')
      if (found === null) throw new Error('no row')
      return found
    })
    const start = row.dataset.start
    const id = row.dataset.item
    const target = canvasElement.querySelector<HTMLElement>('[data-day="2026-12-17"]')
    if (target === null) throw new Error('no target card')
    const from = row.getBoundingClientRect()
    const to = target.getBoundingClientRect()
    const y = from.top + 8
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: row, coords: { clientX: from.left + 30, clientY: y } },
      { target, coords: { clientX: to.left + 40, clientY: to.top + 60 } },
      { target, coords: { clientX: to.left + 41, clientY: to.top + 61 } },
    ])
    await waitFor(() => expect(target).toHaveAttribute('data-drop-target'))
    await userEvent.pointer({ keys: '[/MouseLeft]', target, coords: { clientX: to.left + 41, clientY: to.top + 61 } })
    await waitFor(() => expect(canvasElement.querySelector(`[data-day="2026-12-17"] [data-item="${id}"]`)).not.toBeNull())
    await expect(canvasElement.querySelector(`[data-day="2026-12-17"] [data-item="${id}"]`)).toHaveAttribute('data-start', start ?? '')
    await expect(target).not.toHaveAttribute('data-drop-target')
    await expect(args.onOpenItem).not.toHaveBeenCalled()
  },
}
