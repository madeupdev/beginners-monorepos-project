import plur from "plur";

export function formatDeliveryWindow(minDays, maxDays) {
  return `Delivery in ${minDays}–${maxDays} working ${plur("day", maxDays)}`;
}
