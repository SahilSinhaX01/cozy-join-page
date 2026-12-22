import { Moon, Sun } from "lucide-react";

export default function ModePicker({
  dark,
  change,
}: {
  dark: boolean;
  change: (dark: boolean) => void;
}) {
  return (
    <div className="mode-picker" role="group" aria-label="Color mode">
      <button type="button" aria-pressed={!dark} onClick={() => change(false)}>
        <Sun size={17} /> Light
      </button>
      <button type="button" aria-pressed={dark} onClick={() => change(true)}>
        <Moon size={17} /> Dark
      </button>
    </div>
  );
}
