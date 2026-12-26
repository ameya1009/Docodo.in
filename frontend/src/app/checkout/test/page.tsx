import { notFound } from "next/navigation";
import TestCheckoutClient from "./TestCheckoutClient";

export default function RazorpayTestCheckoutPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <TestCheckoutClient />;
}
