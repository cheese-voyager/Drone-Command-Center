import type { ComponentType } from "react";
import type { WidgetId } from "../../store/overviewWidgetsStore";
import { AttitudeWidget, DroneWidget, DropsWidget, FlightWidget, MapWidget, MotorsWidget, PowerWidget, SeedWidget, SystemWidget, TrendWidget, WeatherWidget, type WidgetProps } from "./widgets";

export const WIDGETS: Record<WidgetId, ComponentType<WidgetProps>> = {
  drone: DroneWidget,
  map: MapWidget,
  flight: FlightWidget,
  power: PowerWidget,
  seed: SeedWidget,
  system: SystemWidget,
  motors: MotorsWidget,
  attitude: AttitudeWidget,
  weather: WeatherWidget,
  trend: TrendWidget,
  drops: DropsWidget,
};
