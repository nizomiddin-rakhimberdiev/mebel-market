import { Link } from 'react-router-dom';
import { Leaf, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center">
        <Leaf className="w-16 h-16 text-primary/30 mx-auto mb-6" />
        <h1 className="font-display text-8xl font-bold text-foreground mb-4">404</h1>
        <p className="font-display text-2xl text-muted-foreground mb-2">Sahifa topilmadi</p>
        <p className="font-body text-muted-foreground mb-8">Siz qidirayotgan sahifa mavjud emas.</p>
        <Button asChild className="font-body gap-2">
          <Link to="/"><ArrowLeft className="w-4 h-4" /> Bosh sahifaga</Link>
        </Button>
      </div>
    </div>
  );
}
