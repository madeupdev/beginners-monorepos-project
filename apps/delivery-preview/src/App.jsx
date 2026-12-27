import { formatDeliveryWindow } from "@monorepo-guide/delivery-window";

export function App() {
  return (
    <main>
      <h1>Delivery preview</h1>
      <p>3 parcels</p>
      <p className="estimate">{formatDeliveryWindow(2, 4)}</p>
    </main>
  );
}
