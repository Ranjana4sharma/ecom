"use client"

import Link from "next/link"
import { Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type LoginGateProps = {
  title: string
  description: string
  /** e.g. /wishlist — passed to login ?next= */
  nextPath: string
  children: React.ReactNode
}

export function LoginGate({ title, description, nextPath, children }: LoginGateProps) {
  return (
    <div className="mx-auto max-w-lg py-12 text-center">
      <Card className="border-dashed">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Lock className="h-6 w-6 text-muted-foreground" />
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button className="bg-revival-orange text-accent-foreground" asChild>
            <Link href={`/auth/login?next=${encodeURIComponent(nextPath)}`}>Log in</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/auth/signup?next=${encodeURIComponent(nextPath)}`}>Create account</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
