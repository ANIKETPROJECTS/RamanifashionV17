import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Package, ShoppingBag } from "lucide-react";
import { format } from "date-fns";
import { useAuthUI } from "@/contexts/AuthUIContext";

export default function Orders() {
  const [, setLocation] = useLocation();
  const { openLogin } = useAuthUI();

  const { data: orders, isLoading, isError, error } = useQuery({
    queryKey: ["/api/orders"],
  });

  // Log orders on load and when they update
  console.log('[ORDERS PAGE] Loaded - isLoading:', isLoading, 'Orders:', orders, 'Error:', error);

  // Auto-check pending payments on page load
  useEffect(() => {
    if (!isLoading && orders && Array.isArray(orders)) {
      console.log('[ORDERS PAGE] Checking for pending payments...');
      if (orders.some((order: any) => order.paymentMethod === 'cod' && order.codAdvanceStatus === 'paid')) {
        sessionStorage.removeItem("checkoutPaymentMethod");
      }
      orders.forEach((order: any) => {
        if (order.paymentStatus === 'pending' && order.phonePeMerchantOrderId) {
          console.log('[ORDERS PAGE] Found pending payment, checking status for:', order.phonePeMerchantOrderId);
          
          // Check payment status from PhonePe
          apiRequest(`/api/payment/phonepe/status/${order.phonePeMerchantOrderId}`, 'GET')
            .then((response: any) => {
              console.log('[ORDERS PAGE] Status check response:', response);
              if (response.state !== 'PENDING') {
                console.log('[ORDERS PAGE] Payment status changed! Refreshing orders...');
                queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
              }
            })
            .catch((err: any) => {
              console.error('[ORDERS PAGE] Error checking payment status:', err);
            });
        }
      });
    }
  }, [isLoading, orders]);

  const isUnauthorized = isError && error && String(error).includes("401:");

  const getPaymentStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800",
      partially_paid: "bg-amber-100 text-amber-800",
      paid: "bg-green-100 text-green-800",
      failed: "bg-red-100 text-red-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  const getPaymentMethodDisplay = (method: string) => {
    if (method.toLowerCase() === 'cod') {
      return 'COD';
    }
    return 'Online';
  };

  const getPaymentMethodSummary = (method: string) => {
    if (method.toLowerCase() === 'cod') {
      return 'COD';
    }
    return 'UPI';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="max-w-7xl mx-auto px-4 py-12 text-center">
          Loading orders...
        </div>
        <Footer />
      </div>
    );
  }

  if (isError || !orders) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="max-w-7xl mx-auto px-4 py-12 text-center">
          <p className="mb-4">
            {isUnauthorized 
              ? "Please login to view your orders" 
              : isError 
                ? "Failed to load orders. Please try again." 
                : "Loading..."}
          </p>
          <div className="flex gap-2 justify-center">
            {isUnauthorized ? (
              <Button onClick={openLogin} data-testid="button-login">
                Login
              </Button>
            ) : isError ? (
              <Button 
                onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/orders"] })}
                data-testid="button-retry"
              >
                Retry
              </Button>
            ) : null}
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const ordersList = orders as any[];

  if (ordersList.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="text-center py-12">
            <Package className="h-24 w-24 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-2xl font-bold mb-2">No orders yet</h2>
            <p className="text-muted-foreground mb-6">Start shopping to see your orders here</p>
            <Button onClick={() => setLocation("/products")} data-testid="button-shop-now">
              Shop Now
            </Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8" data-testid="text-page-title">My Orders</h1>

        <div className="space-y-6">
          {ordersList.map((order: any) => (
            <Card key={order._id} data-testid={`order-${order._id}`}>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle className="text-lg" data-testid={`text-order-number-${order._id}`}>
                      Order #{order.orderNumber}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      Placed on {format(new Date(order.createdAt), "PPP")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge className={getPaymentStatusColor(order.paymentStatus)} data-testid={`badge-payment-status-${order._id}`}>
                      {order.paymentStatus === 'partially_paid'
                        ? `Advance paid ₹${(order.amountPaid || 0).toLocaleString()} · ₹${(order.codAmountDue || 0).toLocaleString()} COD due`
                        : order.paymentStatus === 'paid'
                        ? `Paid via ${getPaymentMethodDisplay(order.paymentMethod)}` 
                        : order.paymentStatus === 'pending' 
                          ? 'Payment Pending' 
                          : 'Payment Failed'}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-3">Order Items</h4>
                    <div className="space-y-3">
                      {order.items.map((item: any, index: number) => (
                        <div key={index} className="flex gap-4" data-testid={`order-item-${order._id}-${index}`}>
                          <img
                            src={item.image || "/default-saree.jpg"}
                            alt={item.name}
                            className="w-16 h-20 object-cover rounded-md"
                            data-testid={`img-item-${index}`}
                            onError={(e) => { e.currentTarget.src = '/default-saree.jpg'; }}
                          />
                          <div className="flex-1">
                            <h5 className="font-medium" data-testid={`text-item-name-${index}`}>{item.name}</h5>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              {item.selectedColor && (
                                <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded" data-testid={`text-item-color-${index}`}>
                                  Color: {item.selectedColor}
                                </span>
                              )}
                              {item.selectedSize && (
                                <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded" data-testid={`text-item-size-${index}`}>
                                  Size: {item.selectedSize}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4 mt-1">
                              <span className="text-sm text-muted-foreground">Qty: {item.quantity}</span>
                              <span className="font-semibold text-primary" data-testid={`text-item-price-${index}`}>
                                ₹{item.price.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-semibold mb-2">Shipping Address</h4>
                      <div className="text-sm space-y-1">
                        <p className="font-medium">{order.shippingAddress.fullName}</p>
                        <p className="text-muted-foreground">{order.shippingAddress.phone}</p>
                        <p className="text-muted-foreground">
                          {order.shippingAddress.address}, {order.shippingAddress.locality}
                        </p>
                        <p className="text-muted-foreground">
                          {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
                        </p>
                        {order.shippingAddress.landmark && (
                          <p className="text-muted-foreground">Landmark: {order.shippingAddress.landmark}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-2">Order Summary</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Subtotal</span>
                          <span data-testid={`text-subtotal-${order._id}`}>₹{order.subtotal.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            {order.paymentMethod === 'cod' && Number(order.codAdvanceAmount) > 0 ? 'COD Shipping Charges (paid online)' : 'Shipping'}
                          </span>
                          <span data-testid={`text-shipping-${order._id}`}>
                            {order.shippingCharges === 0 ? "Free" : `₹${order.shippingCharges}`}
                          </span>
                        </div>
                        {order.paymentMethod === 'cod' && Number(order.codAdvanceAmount) > 0 && (
                          <>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Paid online</span>
                              <span data-testid={`text-paid-${order._id}`}>₹{(order.amountPaid || 0).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">COD due on delivery</span>
                              <span data-testid={`text-cod-due-${order._id}`}>₹{(order.codAmountDue || order.subtotal).toLocaleString()}</span>
                            </div>
                          </>
                        )}
                        {order.discount > 0 && (
                          <div className="flex justify-between text-green-600">
                            <span>Discount</span>
                            <span>-₹{order.discount.toLocaleString()}</span>
                          </div>
                        )}
                        <Separator />
                        <div className="flex justify-between font-bold text-base">
                          <span>Total</span>
                          <span className="text-primary" data-testid={`text-total-${order._id}`}>
                            ₹{order.total.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Payment Method</span>
                          <span>{getPaymentMethodSummary(order.paymentMethod)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Footer />
    </div>
  );
}
