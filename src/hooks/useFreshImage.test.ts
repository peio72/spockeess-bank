import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useFreshImage } from "./useFreshImage";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useFreshImage", () => {
  it("gives each mount its own copy and frees it when unmounted", async () => {
    vi.stubGlobal("fetch", async () => ({ blob: async () => new Blob(["image"]) }));
    let n = 0;
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:copy-${++n}`);
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    const first = renderHook(() => useFreshImage("/logo.webp"));
    await waitFor(() => expect(first.result.current).toBe("blob:copy-1"));
    first.unmount();
    expect(revoke).toHaveBeenCalledWith("blob:copy-1");

    const second = renderHook(() => useFreshImage("/logo.webp"));
    await waitFor(() => expect(second.result.current).toBe("blob:copy-2"));
  });

  it("keeps the shared address when the copy cannot be made", async () => {
    vi.stubGlobal("fetch", async () => Promise.reject(new TypeError("offline")));

    const { result } = renderHook(() => useFreshImage("/logo.webp"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(result.current).toBe("/logo.webp");
  });
});
