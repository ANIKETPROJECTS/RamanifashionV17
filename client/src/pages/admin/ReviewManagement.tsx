import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Search, 
  Star, 
  StarOff, 
  Trash2, 
  ShieldCheck,
  ThumbsUp,
  ChevronLeft,
  ChevronRight,
  Plus,
  Upload,
  User,
  Package,
  ChevronDown,
  Check
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { publishReviewUpdate } from "@/lib/reviewSync";
import { formatDistanceToNow } from "date-fns";

interface Review {
  _id: string;
  productId?: {
    _id: string;
    name: string;
    images: string[];
    category: string;
    price: number;
  } | null;
  customerId: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
  };
  customerName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  helpful: number;
  photos?: string[];
  createdAt: string;
  updatedAt: string;
}

interface AddReviewForm {
  productId: string;
  customerName: string;
  rating: string;
  comment: string;
  verifiedPurchase: boolean;
  photos: string[];
}

interface ReviewProduct {
  _id: string;
  baseProductId?: string;
  name: string;
  category?: string;
}

export default function ReviewManagement() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [verifiedFilter, setVerifiedFilter] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [reviewToDelete, setReviewToDelete] = useState<Review | null>(null);
  const [reviewToLink, setReviewToLink] = useState<Review | null>(null);
  const [linkProductId, setLinkProductId] = useState("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addProductSearch, setAddProductSearch] = useState("");
  const [addProductPickerOpen, setAddProductPickerOpen] = useState(false);
  const [addForm, setAddForm] = useState<AddReviewForm>({
    productId: "",
    customerName: "",
    rating: "5",
    comment: "",
    verifiedPurchase: false,
    photos: [],
  });
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoUploading, setPhotoUploading] = useState(false);
  const limit = 20;

  const adminToken = localStorage.getItem("adminToken");

  const { data: productsData, isLoading: productsLoading } = useQuery<{ products: ReviewProduct[] }>({
    queryKey: ["/api/products", "review-product-picker"],
    queryFn: async () => {
      const res = await fetch("/api/products?inStock=false&limit=500&sort=name&order=asc");
      if (!res.ok) throw new Error("Failed to load products");
      return res.json();
    },
    enabled: (addDialogOpen || !!reviewToLink) && !!adminToken,
  });
  const reviewProducts = Array.from(
    new Map(
      (productsData?.products || []).map((product) => {
        const productId = product.baseProductId || product._id;
        return [productId, { ...product, _id: productId }] as const;
      }),
    ).values(),
  ).sort((a, b) => a.name.localeCompare(b.name));
  const matchingReviewProducts = reviewProducts.filter((product) =>
    product.name.toLocaleLowerCase().includes(addProductSearch.trim().toLocaleLowerCase()),
  );
  const selectedReviewProduct = reviewProducts.find((product) => product._id === addForm.productId);

  const { data: reviewsData, isLoading } = useQuery<{
    reviews: Review[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
    stats: {
      totalReviews: number;
      verifiedPurchases: number;
      averageRating: number;
      totalHelpfulVotes: number;
    };
  }>({
    queryKey: ["/api/admin/reviews", searchQuery, ratingFilter, verifiedFilter, sortBy, sortOrder, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (ratingFilter !== 'all') params.set('rating', ratingFilter);
      if (verifiedFilter !== 'all') params.set('verifiedOnly', 'true');
      params.set('sort', sortBy);
      params.set('order', sortOrder);
      params.set('page', page.toString());
      params.set('limit', limit.toString());

      const url = `/api/admin/reviews?${params.toString()}`;
      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      });

      if (!res.ok) {
        throw new Error(`Failed to fetch reviews: ${res.statusText}`);
      }

      return res.json();
    },
    enabled: !!adminToken,
    refetchInterval: 30000,
  });

  const deleteMutation = useMutation({
    mutationFn: async (review: Review) => {
      return apiRequest(`/api/admin/reviews/${review._id}`, "DELETE");
    },
    onSuccess: (data, review) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviews"], exact: false, refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/homepage"], exact: false, refetchType: 'all' });
      queryClient.invalidateQueries({ queryKey: ["/api/products"], exact: false, refetchType: 'all' });
      if (review.productId?._id) {
        queryClient.invalidateQueries({ queryKey: ["/api/reviews", review.productId._id], exact: false, refetchType: 'all' });
        publishReviewUpdate(review.productId._id);
      }
      toast({
        title: "Review deleted",
        description: "The review has been successfully deleted.",
      });
      setDeleteDialogOpen(false);
      setReviewToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete review",
        variant: "destructive",
      });
    },
  });

  const linkReviewMutation = useMutation({
    mutationFn: async ({ reviewId, productId }: { reviewId: string; productId: string }) => {
      return apiRequest(`/api/admin/reviews/${reviewId}/product`, "PATCH", { productId });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviews"], exact: false, refetchType: "all" });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews", variables.productId], exact: false, refetchType: "all" });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/homepage"], exact: false, refetchType: "all" });
      queryClient.invalidateQueries({ queryKey: ["/api/products"], exact: false, refetchType: "all" });
      toast({ title: "Review linked to saree", description: "It will now appear on the selected product page." });
      setReviewToLink(null);
      setLinkProductId("");
    },
    onError: (error: any) => {
      toast({ title: "Could not link review", description: error.message, variant: "destructive" });
    },
  });

  const addReviewMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to add review");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Review added successfully!" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviews"], exact: false, refetchType: "all" });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews"], exact: false, refetchType: "all" });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/homepage"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"], exact: false, refetchType: "all" });
      setAddDialogOpen(false);
      setAddProductSearch("");
      setAddProductPickerOpen(false);
      setAddForm({ productId: "", customerName: "", rating: "5", comment: "", verifiedPurchase: false, photos: [] });
      setPhotoFiles([]);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handlePhotoFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3);
    setPhotoFiles(files);
  };

  const handleAddReview = async () => {
    if (!addForm.productId || !addForm.customerName.trim() || !addForm.comment.trim()) {
      toast({ title: "Missing fields", description: "Choose a saree and fill in the customer name and review comment.", variant: "destructive" });
      return;
    }

    let uploadedPhotos: string[] = [];
    if (photoFiles.length > 0) {
      setPhotoUploading(true);
      try {
        const uploadPromises = photoFiles.map(async (file) => {
          const formData = new FormData();
          formData.append("image", file);
          const res = await fetch("/api/admin/upload-review-image", {
            method: "POST",
            headers: { Authorization: `Bearer ${adminToken}` },
            body: formData,
          });
          if (!res.ok) throw new Error("Image upload failed");
          const data = await res.json();
          return data.url as string;
        });
        uploadedPhotos = await Promise.all(uploadPromises);
      } catch (err: any) {
        toast({ title: "Photo upload failed", description: err.message, variant: "destructive" });
        setPhotoUploading(false);
        return;
      }
      setPhotoUploading(false);
    }

    addReviewMutation.mutate({
      productId: addForm.productId,
      customerName: addForm.customerName.trim(),
      rating: Number(addForm.rating),
      comment: addForm.comment.trim(),
      verifiedPurchase: addForm.verifiedPurchase,
      photos: uploadedPhotos,
    });
  };

  const handleDeleteClick = (review: Review) => {
    setReviewToDelete(review);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (reviewToDelete) {
      deleteMutation.mutate(reviewToDelete);
    }
  };

  const reviews = reviewsData?.reviews || [];
  const pagination = reviewsData?.pagination;
  const stats = reviewsData?.stats;

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }).map((_, i) => (
      i < rating ? (
        <Star key={i} className="h-4 w-4 fill-yellow-500 text-yellow-500" />
      ) : (
        <StarOff key={i} className="h-4 w-4 text-gray-300" />
      )
    ));
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4) return "bg-green-500/10 text-green-700 dark:text-green-400";
    if (rating >= 3) return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
    return "bg-red-500/10 text-red-700 dark:text-red-400";
  };

  const formatDate = (date: string) => {
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true });
    } catch {
      return "Invalid date";
    }
  };

  const formatFullDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2" data-testid="text-page-title">
                Product Reviews Management
              </h2>
              <p className="text-muted-foreground">
                Manage all product reviews from customers across your store
              </p>
            </div>
            <Button
              onClick={() => setAddDialogOpen(true)}
              className="flex-shrink-0 flex items-center gap-2"
              data-testid="button-add-review"
            >
              <Plus className="h-4 w-4" />
              Add Review
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="border-pink-100 dark:border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Total Reviews</CardTitle>
                <Star className="h-4 w-4 text-pink-600 dark:text-pink-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-white" data-testid="text-total-reviews">
                  {stats?.totalReviews || 0}
                </div>
              </CardContent>
            </Card>

            <Card className="border-pink-100 dark:border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Verified Purchases</CardTitle>
                <ShieldCheck className="h-4 w-4 text-green-600 dark:text-green-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-white" data-testid="text-verified-purchases">
                  {stats?.verifiedPurchases || 0}
                </div>
              </CardContent>
            </Card>

            <Card className="border-pink-100 dark:border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Avg Rating</CardTitle>
                <Star className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-white" data-testid="text-avg-rating">
                  {stats?.averageRating ? stats.averageRating.toFixed(1) : '0.0'}
                </div>
              </CardContent>
            </Card>

            <Card className="border-pink-100 dark:border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Helpful Votes</CardTitle>
                <ThumbsUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-900 dark:text-white" data-testid="text-helpful-votes">
                  {stats?.totalHelpfulVotes || 0}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters and Search */}
          <Card className="mb-6 border-pink-100 dark:border-gray-700">
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search reviews..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    className="pl-9"
                    data-testid="input-search-reviews"
                  />
                </div>

                <Select 
                  value={ratingFilter} 
                  onValueChange={(value) => {
                    setRatingFilter(value);
                    setPage(1);
                  }}
                >
                  <SelectTrigger data-testid="select-rating-filter">
                    <SelectValue placeholder="Filter by rating" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Ratings</SelectItem>
                    <SelectItem value="5">5 Stars</SelectItem>
                    <SelectItem value="4">4 Stars</SelectItem>
                    <SelectItem value="3">3 Stars</SelectItem>
                    <SelectItem value="2">2 Stars</SelectItem>
                    <SelectItem value="1">1 Star</SelectItem>
                  </SelectContent>
                </Select>

                <Select 
                  value={verifiedFilter} 
                  onValueChange={(value) => {
                    setVerifiedFilter(value);
                    setPage(1);
                  }}
                >
                  <SelectTrigger data-testid="select-verified-filter">
                    <SelectValue placeholder="Filter by verification" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Reviews</SelectItem>
                    <SelectItem value="verified">Verified Only</SelectItem>
                  </SelectContent>
                </Select>

                <Select 
                  value={sortBy} 
                  onValueChange={(value) => setSortBy(value)}
                >
                  <SelectTrigger data-testid="select-sort-by">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="createdAt">Date</SelectItem>
                    <SelectItem value="rating">Rating</SelectItem>
                    <SelectItem value="helpful">Helpful Votes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Reviews Table */}
          <Card className="border-pink-100 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">All Reviews</CardTitle>
              <CardDescription>
                Detailed view of all customer reviews with complete information
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-20">
                  <div className="text-center">
                    <div className="w-16 h-16 border-4 border-pink-200 border-t-pink-600 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading reviews...</p>
                  </div>
                </div>
              ) : reviews.length === 0 ? (
                <div className="text-center py-20">
                  <Star className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    No Reviews Found
                  </h3>
                  <p className="text-muted-foreground">
                    {searchQuery || ratingFilter !== 'all' || verifiedFilter !== 'all'
                      ? 'Try adjusting your filters'
                      : 'No reviews have been submitted yet'}
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    {reviews.map((review) => (
                      <Card 
                        key={review._id} 
                        className="border-pink-100 dark:border-gray-700"
                        data-testid={`card-review-${review._id}`}
                      >
                        <CardContent className="p-6">
                          <div className="flex gap-6">
                            {/* Product Image */}
                            <div className="flex-shrink-0">
                              {review.productId?.images?.[0] ? (
                                <img
                                  src={review.productId.images[0]}
                                  alt={review.productId.name}
                                  className="w-24 h-24 object-cover rounded-lg border border-pink-100 dark:border-gray-700"
                                />
                              ) : (
                                <div className="w-24 h-24 bg-pink-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                                  <Package className="h-8 w-8 text-pink-300 dark:text-gray-500" />
                                </div>
                              )}
                            </div>

                            {/* Review Content */}
                            <div className="flex-1 min-w-0">
                              {/* Header */}
                              <div className="flex items-start justify-between gap-4 mb-3">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                      {review.productId?.name || 'No linked product'}
                                    </h4>
                                    {!review.productId && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          setReviewToLink(review);
                                          setLinkProductId("");
                                        }}
                                        data-testid={`button-link-review-${review._id}`}
                                      >
                                        Link to saree
                                      </Button>
                                    )}
                                    {review.verifiedPurchase && (
                                      <Badge variant="default" className="bg-green-500/10 text-green-700 dark:text-green-400 hover:bg-green-500/20">
                                        <ShieldCheck className="h-3 w-3 mr-1" />
                                        Verified
                                      </Badge>
                                    )}
                                  </div>
                                  {review.productId?.category && (
                                    <p className="text-xs text-muted-foreground">
                                      {review.productId.category}
                                    </p>
                                  )}
                                </div>

                                <div className="flex flex-col items-end gap-2">
                                  <Badge className={getRatingColor(review.rating)}>
                                    <div className="flex items-center gap-1">
                                      <Star className="h-3 w-3 fill-current" />
                                      {review.rating}
                                    </div>
                                  </Badge>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDeleteClick(review)}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                                    data-testid={`button-delete-${review._id}`}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>

                              {/* Review Stars */}
                              <div className="flex items-center gap-1 mb-3">
                                {renderStars(review.rating)}
                              </div>

                              {/* Review Comment */}
                              <div className="mb-4">
                                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                                  {review.comment}
                                </p>
                              </div>

                              {/* Review Photos */}
                              {review.photos && review.photos.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-4">
                                  {review.photos.map((photo, idx) => (
                                    <a
                                      key={idx}
                                      href={photo}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block"
                                    >
                                      <img
                                        src={photo}
                                        alt={`Review photo ${idx + 1}`}
                                        className="w-20 h-20 object-cover rounded-lg border border-pink-100 dark:border-gray-700 hover:opacity-80 transition-opacity cursor-pointer"
                                        data-testid={`img-review-photo-${review._id}-${idx}`}
                                      />
                                    </a>
                                  ))}
                                </div>
                              )}

                              {/* Customer Info */}
                              <div className="flex flex-wrap gap-4 text-xs text-muted-foreground mb-3">
                                <div className="flex items-center gap-1">
                                  <User className="h-3 w-3" />
                                  <span className="font-medium">{review.customerName || review.customerId?.name || 'Anonymous'}</span>
                                </div>
                                {review.customerId?.email && (
                                  <span>{review.customerId.email}</span>
                                )}
                                {review.customerId?.phone && (
                                  <span>{review.customerId.phone}</span>
                                )}
                              </div>

                              {/* Footer */}
                              <div className="flex items-center justify-between pt-3 border-t border-pink-100 dark:border-gray-700">
                                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <ThumbsUp className="h-3 w-3" />
                                    <span>{review.helpful || 0} helpful</span>
                                  </div>
                                  <span>Posted {formatDate(review.createdAt)}</span>
                                  {review.updatedAt !== review.createdAt && (
                                    <span className="text-yellow-600 dark:text-yellow-400">
                                      Updated {formatDate(review.updatedAt)}
                                    </span>
                                  )}
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  {formatFullDate(review.createdAt)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Pagination */}
                  {pagination && pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between mt-6 pt-6 border-t border-pink-100 dark:border-gray-700">
                      <div className="text-sm text-muted-foreground">
                        Showing {((page - 1) * limit) + 1} to {Math.min(page * limit, pagination.total)} of {pagination.total} reviews
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPage(page - 1)}
                          disabled={page === 1}
                          data-testid="button-prev-page"
                        >
                          <ChevronLeft className="h-4 w-4 mr-1" />
                          Previous
                        </Button>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: Math.min(5, pagination.totalPages) }).map((_, i) => {
                            const pageNumber = i + 1;
                            return (
                              <Button
                                key={pageNumber}
                                variant={page === pageNumber ? "default" : "outline"}
                                size="sm"
                                onClick={() => setPage(pageNumber)}
                                className="w-9"
                              >
                                {pageNumber}
                              </Button>
                            );
                          })}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPage(page + 1)}
                          disabled={page === pagination.totalPages}
                          data-testid="button-next-page"
                        >
                          Next
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Review Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={(open) => { setAddDialogOpen(open); if (!open) { setPhotoFiles([]); setAddProductSearch(""); setAddProductPickerOpen(false); } }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Review</DialogTitle>
            <DialogDescription>
              Create a review for a saree. It will appear beneath that product and in homepage testimonials.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label htmlFor="add-name">Customer Name *</Label>
              <Input
                id="add-name"
                placeholder="e.g. Priya Sharma"
                value={addForm.customerName}
                onChange={(e) => setAddForm((f) => ({ ...f, customerName: e.target.value }))}
                data-testid="input-add-customer-name"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="add-product">Saree *</Label>
              <Popover open={addProductPickerOpen} onOpenChange={setAddProductPickerOpen}>
                <PopoverTrigger asChild>
                  <div className="relative">
                    <Input
                      id="add-product"
                      role="combobox"
                      aria-label="Choose a saree"
                      aria-expanded={addProductPickerOpen}
                      aria-controls="add-review-product-options"
                      placeholder={productsLoading ? "Loading sarees..." : "Choose a saree or type to search"}
                      value={addProductSearch || selectedReviewProduct?.name || ""}
                      onFocus={(e) => {
                        setAddProductPickerOpen(true);
                        if (addForm.productId) e.currentTarget.select();
                      }}
                      onChange={(e) => {
                        setAddProductSearch(e.target.value);
                        setAddForm((f) => ({ ...f, productId: "" }));
                        setAddProductPickerOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setAddProductPickerOpen(false);
                        if (e.key === "Enter" && matchingReviewProducts.length === 1) {
                          e.preventDefault();
                          const product = matchingReviewProducts[0];
                          setAddForm((f) => ({ ...f, productId: product._id }));
                          setAddProductSearch("");
                          setAddProductPickerOpen(false);
                        }
                      }}
                      data-testid="select-add-product"
                    />
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[var(--radix-popover-trigger-width)] p-1"
                  align="start"
                  onOpenAutoFocus={(e) => e.preventDefault()}
                >
                  <div id="add-review-product-options" role="listbox" className="max-h-60 overflow-y-auto">
                    {productsLoading ? (
                      <p className="px-3 py-2 text-sm text-muted-foreground">Loading sarees...</p>
                    ) : matchingReviewProducts.length > 0 ? (
                      matchingReviewProducts.map((product) => (
                        <button
                          key={product._id}
                          type="button"
                          role="option"
                          aria-selected={addForm.productId === product._id}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setAddForm((f) => ({ ...f, productId: product._id }));
                            setAddProductSearch("");
                            setAddProductPickerOpen(false);
                          }}
                          className="flex w-full items-center justify-between rounded-sm px-3 py-2 text-left text-sm hover:bg-accent focus:bg-accent focus:outline-none"
                        >
                          <span>{product.name}{product.category ? ` · ${product.category}` : ""}</span>
                          {addForm.productId === product._id && <Check className="h-4 w-4" />}
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-2 text-sm text-muted-foreground">
                        {reviewProducts.length === 0 ? "No products available" : "No matching sarees"}
                      </p>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-1">
              <Label htmlFor="add-rating">Rating *</Label>
              <Select
                value={addForm.rating}
                onValueChange={(v) => setAddForm((f) => ({ ...f, rating: v }))}
              >
                <SelectTrigger id="add-rating" data-testid="select-add-rating">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 Stars ★★★★★</SelectItem>
                  <SelectItem value="4">4 Stars ★★★★</SelectItem>
                  <SelectItem value="3">3 Stars ★★★</SelectItem>
                  <SelectItem value="2">2 Stars ★★</SelectItem>
                  <SelectItem value="1">1 Star ★</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="add-comment">Review Comment *</Label>
              <Textarea
                id="add-comment"
                placeholder="Write the review..."
                rows={4}
                value={addForm.comment}
                onChange={(e) => setAddForm((f) => ({ ...f, comment: e.target.value }))}
                data-testid="input-add-comment"
              />
            </div>

            <div className="space-y-2">
              <Label>Customer Photos (optional, max 3)</Label>
              <label
                htmlFor="add-photos-upload"
                className="flex items-center gap-2 cursor-pointer w-fit px-4 py-2 bg-pink-100 dark:bg-pink-900 text-pink-700 dark:text-pink-200 rounded-md hover:bg-pink-200 dark:hover:bg-pink-800 text-sm"
              >
                <Upload className="h-4 w-4" />
                {photoFiles.length > 0 ? `${photoFiles.length} photo(s) selected` : "Upload Photos"}
              </label>
              <input
                id="add-photos-upload"
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handlePhotoFiles}
                data-testid="input-add-photos-upload"
              />
              {photoFiles.length > 0 && (
                <div className="flex gap-2 flex-wrap mt-2">
                  {photoFiles.map((file, i) => (
                    <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-border">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`preview ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setPhotoFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full text-xs flex items-center justify-center"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="add-verified"
                checked={addForm.verifiedPurchase}
                onCheckedChange={(checked) => setAddForm((f) => ({ ...f, verifiedPurchase: !!checked }))}
                data-testid="checkbox-add-verified"
              />
              <Label htmlFor="add-verified" className="cursor-pointer">
                Mark as Verified Purchase
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setAddDialogOpen(false); setPhotoFiles([]); }} data-testid="button-cancel-add">
              Cancel
            </Button>
            <Button
              onClick={handleAddReview}
              disabled={addReviewMutation.isPending || photoUploading || productsLoading || reviewProducts.length === 0}
              data-testid="button-submit-add-review"
            >
              {photoUploading ? "Uploading photos..." : addReviewMutation.isPending ? "Adding..." : "Add Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Link an older review to its product */}
      <Dialog
        open={!!reviewToLink}
        onOpenChange={(open) => {
          if (!open) {
            setReviewToLink(null);
            setLinkProductId("");
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Link Review to Saree</DialogTitle>
            <DialogDescription>
              Choose the saree this review belongs to. The review will then appear on that product page and in homepage testimonials.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="link-review-product">Saree *</Label>
            <Select value={linkProductId} onValueChange={setLinkProductId}>
              <SelectTrigger id="link-review-product" data-testid="select-link-review-product">
                <SelectValue placeholder={productsLoading ? "Loading sarees..." : "Choose a saree"} />
              </SelectTrigger>
              <SelectContent>
                {reviewProducts.map((product) => (
                  <SelectItem key={product._id} value={product._id}>
                    {product.name}{product.category ? ` · ${product.category}` : ""}
                  </SelectItem>
                ))}
                {!productsLoading && reviewProducts.length === 0 && (
                  <SelectItem value="__no-products" disabled>No products available</SelectItem>
                )}
              </SelectContent>
            </Select>
            {reviewToLink?.comment && (
              <p className="text-sm text-muted-foreground line-clamp-2">
                “{reviewToLink.comment}”
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewToLink(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (reviewToLink && linkProductId) {
                  linkReviewMutation.mutate({ reviewId: reviewToLink._id, productId: linkProductId });
                }
              }}
              disabled={!linkProductId || productsLoading || reviewProducts.length === 0 || linkReviewMutation.isPending}
              data-testid="button-confirm-link-review"
            >
              {linkReviewMutation.isPending ? "Linking..." : "Link Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Review</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this review? This action cannot be undone.
              <div className="mt-4 p-3 bg-pink-50 dark:bg-gray-800 rounded-lg">
                <p className="font-semibold text-sm text-gray-900 dark:text-white mb-1">
                  {reviewToDelete?.productId?.name || "No linked product"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {reviewToDelete?.comment} • {reviewToDelete?.customerName} • {reviewToDelete?.rating} stars
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700 text-white"
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
