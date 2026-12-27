import plur from "plur";
import { formatDeliveryWindow } from "@monorepo-guide/delivery-window";

const parcels = 3;

console.log(`${parcels} ${plur("parcel", parcels)}. ${formatDeliveryWindow(2, 4)}`);
