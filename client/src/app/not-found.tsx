import Link from "next/link";
import { Home } from "lucide-react";
import { Container } from "@/shared/components/container";
import { EmptyState } from "@/shared/components/empty-state";
import { Button } from "@/shared/components/ui/button";

export default function NotFound() {
  return (
    <Container className="flex flex-1 items-center justify-center py-16">
      <EmptyState
        stamp="Not on file"
        title="Nothing at this address"
        description="This page doesn't exist. Ingredient reports live on the home page."
        action={
          <Button asChild size="lg">
            <Link href="/">
              <Home data-icon="inline-start" aria-hidden="true" />
              Read a label
            </Link>
          </Button>
        }
      />
    </Container>
  );
}
