import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { AmountField } from "./AmountField";

function Harness({ initial = 0 }: { initial?: number }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <AmountField label="Amount" value={value} onChange={setValue} />
      <output>{value}</output>
    </>
  );
}

const field = () => screen.getByRole("textbox", { name: "Amount" });
const cents = () => screen.getByRole("status").textContent;

describe("AmountField", () => {
  it("shows the amount with two decimals", () => {
    render(<Harness initial={150000} />);

    expect(field()).toHaveValue("1,500.00");
  });

  it("fills from the right as digits are typed", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(field(), "1");
    expect(field()).toHaveValue("0.01");
    await user.type(field(), "234");
    expect(field()).toHaveValue("12.34");
    expect(cents()).toBe("1234");
  });

  it("removes the last digit on backspace", async () => {
    const user = userEvent.setup();
    render(<Harness initial={1234} />);

    await user.type(field(), "{Backspace}");

    expect(field()).toHaveValue("1.23");
  });

  it("ignores letters and symbols", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(field(), "a1.b2-");

    expect(field()).toHaveValue("0.12");
  });

  it("reads a pasted amount as written, and ignores a paste without digits", async () => {
    const user = userEvent.setup();
    render(<Harness initial={1234} />);

    await user.click(field());
    await user.paste("1,000.5");
    expect(field()).toHaveValue("1,000.50");

    await user.paste("abc");
    expect(cents()).toBe("100050");
  });

  it("appends at the end wherever the caret was placed", async () => {
    const user = userEvent.setup();
    render(<Harness initial={1234} />);

    await user.type(field(), "5", { initialSelectionStart: 0, initialSelectionEnd: 0 });

    expect(field()).toHaveValue("123.45");
  });

  it("uses a numeric keypad on touch devices", () => {
    render(<Harness />);

    expect(field()).toHaveAttribute("inputmode", "numeric");
  });
});
