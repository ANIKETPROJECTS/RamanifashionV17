import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertCircle, Loader2, PackagePlus, Send } from "lucide-react";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface QuickShipTestOrder {
  _id: string;
  orderNumber: string;
  productName: string;
  productAmount: number;
  status: "draft" | "pending" | "submitted" | "failed";
  paymentMethod: "cod" | "prepaid";
  codAmount: number;
  quickshipError?: string;
  quickshipCreatedAt?: string;
  quickshipResponse?: unknown;
}

interface TestProduct {
  _id: string;
  name: string;
  price: number;
  category: string;
  sku: string;
}

interface QuickShipConfig {
  mode: "test" | "live";
  configured: boolean;
  missing: string[];
}

const emptyRecipient = {
  fullName: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  landmark: "",
};

export default function QuickShipTestOrders({ config }: { config?: QuickShipConfig }) {
  const { toast } = useToast();
  const [recipient, setRecipient] = useState(emptyRecipient);
  const [packageType, setPackageType] = useState("");
  const [shippingMode, setShippingMode] = useState("1");
  const [weightGrams, setWeightGrams] = useState("");
  const [lengthCm, setLengthCm] = useState("");
  const [widthCm, setWidthCm] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "prepaid">("prepaid");
  const [codAmount, setCodAmount] = useState("100");
  const [productId, setProductId] = useState("");

  const productsQuery = useQuery<TestProduct[]>({
    queryKey: ["/api/admin/quickship/test-products"],
    queryFn: async () => apiRequest("/api/admin/quickship/test-products", "GET"),
    enabled: config?.mode === "test" && config.configured,
  });
  const ordersQuery = useQuery<QuickShipTestOrder[]>({
    queryKey: ["/api/admin/quickship/test-orders"],
    queryFn: async () => apiRequest("/api/admin/quickship/test-orders", "GET"),
    enabled: config?.mode === "test" && config.configured,
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest("/api/admin/quickship/test-orders", "POST", { productId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/quickship/test-orders"] });
      setRecipient(emptyRecipient);
      setPackageType("");
      setShippingMode("1");
      setWeightGrams("");
      setLengthCm("");
      setWidthCm("");
      setHeightCm("");
      setPaymentMethod("prepaid");
      setCodAmount("100");
      toast({ title: "QuickShip test order created", description: "This draft is separate from real orders and inventory." });
    },
    onError: (error: any) => toast({ title: "Could not create test order", description: error.message, variant: "destructive" }),
  });

  const sendMutation = useMutation({
    mutationFn: ({ orderId, payload }: { orderId: string; payload: Record<string, unknown> }) =>
      apiRequest(`/api/admin/quickship/test-orders/${orderId}/send`, "POST", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/quickship/test-orders"] });
      toast({ title: "Test order submitted to QuickShip", description: "Check QuickShip’s Test section and the saved response below." });
    },
    onError: (error: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/quickship/test-orders"] });
      toast({ title: "QuickShip test request failed", description: error.message, variant: "destructive" });
    },
  });

  const testOrders = ordersQuery.data || [];
  const activeOrder = useMemo(
    () => testOrders.find((order) => order.status !== "submitted"),
    [testOrders],
  );
  const submittedOrders = testOrders.filter((order) => order.status === "submitted");
  const canSend = Boolean(
    activeOrder &&
    packageType &&
    weightGrams &&
    lengthCm &&
    widthCm &&
    heightCm &&
    recipient.fullName.trim() &&
    recipient.phone.trim() &&
    recipient.address.trim() &&
    recipient.city.trim() &&
    recipient.state.trim() &&
    recipient.pincode.trim(),
  );

  if (config?.mode !== "test") return null;

  return (
    <Card data-testid="quickship-test-orders">
      <CardContent className="p-4 md:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold">QuickShip test order</h2>
              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">TEST ONLY</Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Creates a separate test record for the selected product. It does not create a sale, change stock, or notify a customer.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => createMutation.mutate()}
            disabled={!config.configured || !productId || createMutation.isPending || Boolean(activeOrder)}
            data-testid="button-create-quickship-test-order"
          >
            {createMutation.isPending
              ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              : <PackagePlus className="mr-2 h-4 w-4" />}
            {activeOrder ? "Finish current test order" : "Create test order"}
          </Button>
        </div>

        {!config.configured && (
          <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
            QuickShip is missing configuration: {config.missing.join(", ")}.
          </p>
        )}

        {ordersQuery.isLoading && <p className="text-sm text-muted-foreground">Loading test orders…</p>}
        {ordersQuery.error && <p className="text-sm text-red-700">Could not load QuickShip test orders.</p>}

        {activeOrder && (
          <div className="space-y-4 border-t pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-sm font-semibold">{activeOrder.orderNumber}</p>
                <p className="text-xs text-muted-foreground">{activeOrder.productName} · ₹{activeOrder.productAmount}</p>
              </div>
              <Badge className={
                activeOrder.status === "failed"
                  ? "bg-red-100 text-red-800"
                  : activeOrder.status === "pending"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-100 text-slate-800"
              }>
                {activeOrder.status}
              </Badge>
            </div>

            {activeOrder.status === "pending" && (
              <p className="flex gap-2 rounded-md bg-amber-50 p-3 text-xs text-amber-900">
                <AlertCircle className="h-4 w-4 shrink-0" />
                The request may have reached QuickShip. Check its Test section before retrying.
              </p>
            )}
            {activeOrder.status === "failed" && (
              <p className="flex gap-2 rounded-md bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>
                  {activeOrder.quickshipError || "The request failed."} Check QuickShip’s Test section before retrying, in case it was accepted.
                </span>
              </p>
            )}

            <div>
              <p className="mb-2 text-sm font-medium">Test recipient details</p>
              <p className="mb-3 text-xs text-muted-foreground">Use a test recipient/address approved by QuickShip, not a real customer’s details.</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Recipient name">
                  <Input value={recipient.fullName} onChange={(event) => setRecipient({ ...recipient, fullName: event.target.value })} />
                </Field>
                <Field label="Test phone number (10 digits)">
                  <Input type="tel" value={recipient.phone} onChange={(event) => setRecipient({ ...recipient, phone: event.target.value })} />
                </Field>
                <Field label="Address">
                  <Textarea rows={2} value={recipient.address} onChange={(event) => setRecipient({ ...recipient, address: event.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="City">
                    <Input value={recipient.city} onChange={(event) => setRecipient({ ...recipient, city: event.target.value })} />
                  </Field>
                  <Field label="State">
                    <Input value={recipient.state} onChange={(event) => setRecipient({ ...recipient, state: event.target.value })} />
                  </Field>
                </div>
                <Field label="6-digit pincode">
                  <Input inputMode="numeric" maxLength={6} value={recipient.pincode} onChange={(event) => setRecipient({ ...recipient, pincode: event.target.value })} />
                </Field>
                <Field label="Landmark (optional)">
                  <Input value={recipient.landmark} onChange={(event) => setRecipient({ ...recipient, landmark: event.target.value })} />
                </Field>
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">Parcel details</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Package type">
                  <Select value={packageType} onValueChange={setPackageType}>
                    <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Flyer</SelectItem>
                      <SelectItem value="2">Cardboard</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Shipping mode">
                  <Select value={shippingMode} onValueChange={setShippingMode}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Surface</SelectItem>
                      <SelectItem value="2">Express</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Weight (grams)">
                  <Input type="number" min="1" step="1" value={weightGrams} onChange={(event) => setWeightGrams(event.target.value)} />
                </Field>
                <Field label="Length (cm)">
                  <Input type="number" min="0.1" step="0.1" value={lengthCm} onChange={(event) => setLengthCm(event.target.value)} />
                </Field>
                <Field label="Width (cm)">
                  <Input type="number" min="0.1" step="0.1" value={widthCm} onChange={(event) => setWidthCm(event.target.value)} />
                </Field>
                <Field label="Height (cm)">
                  <Input type="number" min="0.1" step="0.1" value={heightCm} onChange={(event) => setHeightCm(event.target.value)} />
                </Field>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Payment method">
                <Select value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as "cod" | "prepaid")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="prepaid">Prepaid</SelectItem>
                    <SelectItem value="cod">Cash on delivery</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              {paymentMethod === "cod" && (
                <Field label="Amount to collect (₹)">
                  <Input type="number" min="0" max={activeOrder.productAmount} value={codAmount} onChange={(event) => setCodAmount(event.target.value)} />
                </Field>
              )}
            </div>

            <Button
              className="w-full"
              disabled={!canSend || sendMutation.isPending || activeOrder.status === "pending"}
              onClick={() => {
                if (activeOrder.status === "failed" && !window.confirm("Check QuickShip’s Test section first. Retry only if this test order was not accepted.")) return;
                sendMutation.mutate({
                  orderId: activeOrder._id,
                  payload: {
                    recipient,
                    packageDetails: { packageType, shippingMode, weightGrams, lengthCm, widthCm, heightCm },
                    paymentMethod,
                    codAmount: paymentMethod === "cod" ? Number(codAmount) : 0,
                  },
                });
              }}
              data-testid="button-send-quickship-test-order"
            >
              {sendMutation.isPending
                ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Sending test request…</>
                : <><Send className="mr-2 h-4 w-4" />Send test order to QuickShip</>}
            </Button>
          </div>
        )}

        {!activeOrder && (
          <div className="max-w-xl space-y-1">
            <Label>Catalog product for the test order</Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger>
                <SelectValue placeholder={productsQuery.isLoading ? "Loading products…" : "Choose a product"} />
              </SelectTrigger>
              <SelectContent>
                {(productsQuery.data || []).map((product) => (
                  <SelectItem key={product._id} value={product._id}>
                    {product.name} — ₹{product.price.toLocaleString("en-IN")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {productsQuery.error && <p className="text-xs text-red-700">Could not load catalog products.</p>}
          </div>
        )}

        {submittedOrders.length > 0 && (
          <div className="space-y-2 border-t pt-3">
            <p className="text-sm font-medium">Submitted test bookings</p>
            {submittedOrders.map((order) => (
              <details key={order._id} className="rounded-md border p-3">
                <summary className="cursor-pointer text-sm">
                  <span className="font-mono">{order.orderNumber}</span>
                  <span className="ml-2 text-muted-foreground">
                    {order.quickshipCreatedAt ? format(new Date(order.quickshipCreatedAt), "dd MMM yyyy, hh:mm a") : ""}
                  </span>
                </summary>
                <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-2 text-xs">
                  {JSON.stringify(order.quickshipResponse, null, 2)}
                </pre>
              </details>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
