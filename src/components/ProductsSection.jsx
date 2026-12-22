import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Play, Images, Package, Loader2 } from 'lucide-react';
import { useSiteContent } from '@/hooks/useSiteContent';
import { useCatalogue } from '@/hooks/useCatalogue';

export default function ProductsSection() {
  const { getContent } = useSiteContent();
  const { products, categories, loading } = useCatalogue();
  const heading = getContent('products', 'heading', 'Our Product Catalogue');
  const bodyText = getContent(
    'products',
    'body_text',
    'Browse our latest wholesale products. Open any product to watch its video and view designs.'
  );

  const getCategoryLabel = (categoryId) => categories.find((c) => c.id === categoryId)?.label || '';

  return (
    <section id="products" className="py-24 bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="text-primary font-semibold text-sm uppercase tracking-wider mb-3">Our Product Range</div>
          <h2 className="text-4xl font-bold text-foreground font-playfair mb-4">{heading}</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">{bodyText}</p>
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-2xl border border-border">
            <Package className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">No products added yet.</p>
          </div>
        ) : (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product, i) => {
                const thumbnail = product.thumbnail || product.images?.[0] || '';
                const hasVideo = !!product.videoUrl;
                const categoryLabel = getCategoryLabel(product.categoryId);
                const productLink = `/catalogue?item=${encodeURIComponent(product.id)}`;

                return (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: (i % 3) * 0.08 }}
                    className="bg-card rounded-2xl overflow-hidden border border-border hover:border-primary/40 hover:shadow-xl transition-all duration-300 flex flex-col"
                  >
                    <Link to={productLink} className="relative aspect-[4/5] block overflow-hidden bg-slate-100 group">
                      {thumbnail ? (
                        <img
                          src={thumbnail}
                          alt={product.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="w-10 h-10 text-slate-300" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-transparent" />

                      {product.grade && (
                        <span className="absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-black/70 text-white">
                          {product.grade}
                        </span>
                      )}
                      {hasVideo && (
                        <span className="absolute top-3 right-3 text-[10px] font-bold px-2 py-0.5 rounded-md bg-primary/90 text-white">
                          Video
                        </span>
                      )}

                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                          {hasVideo ? <Play className="w-5 h-5 fill-white ml-0.5" /> : <Images className="w-5 h-5" />}
                        </span>
                      </div>

                      <div className="absolute bottom-3 left-3 right-3">
                        {categoryLabel && (
                          <div className="text-[11px] text-accent font-semibold mb-0.5">{categoryLabel}</div>
                        )}
                        <h3 className="text-base font-bold text-white line-clamp-2 leading-snug">{product.title}</h3>
                      </div>
                    </Link>

                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <p className="text-muted-foreground text-sm leading-relaxed line-clamp-2 mb-4">
                        {product.description}
                      </p>
                      <div className="flex items-center gap-2 pt-3 border-t border-border/70">
                        <Link
                          to={productLink}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
                        >
                          {hasVideo ? (
                            <>
                              <Play className="w-3.5 h-3.5 fill-current" /> Watch Video &amp; Designs
                            </>
                          ) : (
                            <>
                              <Images className="w-3.5 h-3.5" /> View Designs
                            </>
                          )}
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="text-center mt-10">
              <Link
                to="/catalogue"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all text-sm shadow-md"
              >
                View Full Catalogue <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
