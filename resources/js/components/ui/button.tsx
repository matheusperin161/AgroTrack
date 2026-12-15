import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-base font-semibold ring-offset-background transition-all active:scale-[0.98] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
    {
        variants: {
            variant: {
                default: 'bg-broto text-white shadow-sm hover:bg-broto-600 dark:text-mata',
                escuro: 'bg-mata text-white hover:bg-mata-700 dark:bg-capim dark:text-mata',
                destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
                outline: 'border-2 border-input bg-card text-mata hover:bg-capim-50 dark:text-capim dark:hover:bg-secondary',
                secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
                ghost: 'text-mata hover:bg-capim/60 dark:text-capim dark:hover:bg-secondary',
                link: 'text-primary underline-offset-4 hover:underline',
            },
            size: {
                default: 'min-h-12 px-5 py-2 [&_svg]:size-5',
                sm: 'min-h-10 rounded-lg px-3 text-sm',
                lg: 'min-h-14 px-7 text-lg [&_svg]:size-6',
                icon: 'h-12 w-12 [&_svg]:size-5',
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'default',
        },
    },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
    asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = 'Button';

export { Button, buttonVariants };
