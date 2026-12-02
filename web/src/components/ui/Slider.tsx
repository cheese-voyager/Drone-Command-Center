import type { InputHTMLAttributes } from "react";

interface SliderProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  valueLabel?: string;
}

export function Slider({ label, valueLabel, id, ...rest }: SliderProps) {
  const sliderId = id ?? rest.name ?? "slider";
  return (
    <div className="av-field av-slider">
      {label ? (
        <label className="av-field__label" htmlFor={sliderId}>
          {label}
        </label>
      ) : null}
      <div className="av-slider__row">
        <input id={sliderId} type="range" {...rest} />
        <output className="av-slider__value av-num" htmlFor={sliderId}>
          {valueLabel ?? String(rest.value ?? "")}
        </output>
      </div>
    </div>
  );
}
