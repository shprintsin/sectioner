// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Canvas from "./Canvas";

afterEach(() => vi.unstubAllGlobals());

function scan() {
  vi.stubGlobal("ResizeObserver", class { observe = vi.fn(); disconnect = vi.fn(); });
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(532);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(532);
  const props = {
    width: 500, height: 500, imageUrl: "/scan.jpg", tool: "select" as const,
    rects: [], overlays: [], arrows: [], focus: null, focusKey: "page",
    onMarquee: vi.fn(), onPick: vi.fn(), onZoom: vi.fn(), onFit: vi.fn(), onViewport: vi.fn(),
  };
  const { container, rerender } = render(<Canvas {...props} zoom={2} />);
  const view = container.querySelector(".om-scroll")!;
  return { view, zoom: props.onZoom, resize: (z: number) => rerender(<Canvas {...props} zoom={z} />) };
}

it("zooms at the pointer with an unmodified wheel and reverses with the opposite tick", () => {
  const { view, zoom, resize } = scan();
  view.scrollLeft = 120;
  view.scrollTop = 200;
  const pointer = { clientX: 96, clientY: 116 };
  expect(fireEvent.wheel(view, { ...pointer, deltaY: -100 })).toBe(false);
  expect(zoom).toHaveBeenCalledWith(1.12);
  resize(2 * 1.12);
  // The same scan pixel (100, 150) stays under the pointer, with a 16px page margin.
  expect(view.scrollLeft).toBeCloseTo(144);
  expect(view.scrollTop).toBeCloseTo(236);
  fireEvent.wheel(view, { ...pointer, deltaY: 100 });
  expect(zoom).toHaveBeenLastCalledWith(1 / 1.12);
  resize(2);
  expect(view.scrollLeft).toBeCloseTo(120);
  expect(view.scrollTop).toBeCloseTo(200);
});

it("leaves horizontal and shifted scrolling alone and keeps modified wheel zoom", () => {
  const { view, zoom } = scan();
  expect(fireEvent.wheel(view, { deltaX: 20 })).toBe(true);
  expect(fireEvent.wheel(view, { deltaY: 20, shiftKey: true })).toBe(true);
  expect(zoom).not.toHaveBeenCalled();
  fireEvent.wheel(view, { deltaY: -3, deltaMode: 1, ctrlKey: true });
  expect(zoom).toHaveBeenCalledWith(1.12);
  fireEvent.wheel(view, { deltaY: -5, metaKey: true });
  expect(zoom.mock.calls[1][0]).toBeGreaterThan(1);
  expect(zoom.mock.calls[1][0]).toBeLessThan(1.12);
});
