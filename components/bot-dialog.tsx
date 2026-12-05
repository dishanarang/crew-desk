"use client"

import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { ShuffleIcon } from "lucide-react"
import { nanoid } from "nanoid"
import { Controller, useForm } from "react-hook-form"

import { createBot } from "@/actions/bot"
import { ChatAvatar } from "@/components/chat-avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { createBotSchema, type CreateBotInput } from "@/lib/db/schema"

const FORM_ID = "bot-form"

// One click fills in the job and how the bot should work.
const TEMPLATES = [
  {
    job: "Research assistant",
    instructions:
      "Answer briefly, cite sources, and ask before running anything destructive.",
  },
  {
    job: "Code reviewer",
    instructions:
      "Point out bugs and risky changes first, then style. Suggest concrete fixes.",
  },
  {
    job: "Writing editor",
    instructions:
      "Tighten wording and fix grammar. Keep the author's voice and explain big changes.",
  },
  {
    job: "Tutor",
    instructions:
      "Explain step by step, check understanding with a question, and never just give the answer.",
  },
] as const

function emptyBot(): CreateBotInput {
  return { name: "", avatar: nanoid(), job: "", instructions: "" }
}

export function BotDialog({
  trigger,
  open: openProp,
  onOpenChange,
}: {
  /** Opens the dialog on click. Leave out when the parent controls `open`. */
  trigger?: React.ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false)
  const open = openProp ?? uncontrolledOpen
  const [isPending, startTransition] = React.useTransition()

  const form = useForm({
    resolver: zodResolver(createBotSchema),
    defaultValues: emptyBot(),
  })

  function setOpen(next: boolean) {
    // Start every new bot with a blank form and a fresh face.
    if (next) form.reset(emptyBot())
    if (openProp === undefined) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  // A parent that controls `open` opens the dialog without calling setOpen,
  // so also reset once it has finished closing.
  function handleOpenChangeComplete(isOpen: boolean) {
    if (!isOpen) form.reset(emptyBot())
  }

  function applyTemplate(template: (typeof TEMPLATES)[number]) {
    form.setValue("job", template.job, { shouldValidate: true })
    form.setValue("instructions", template.instructions, {
      shouldValidate: true,
    })
  }

  function onSubmit(data: CreateBotInput) {
    startTransition(async () => {
      const result = await createBot(data)
      if ("error" in result) {
        toast.add({
          title: "Couldn't create the bot",
          description: result.error,
        })
        return
      }
      toast.add({ title: `${result.bot.name} is ready` })
      setOpen(false)
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={handleOpenChangeComplete}
    >
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New bot</DialogTitle>
          <DialogDescription>
            Give it a face, a name, and a job to do.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((template) => (
            <Button
              key={template.job}
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => applyTemplate(template)}
            >
              {template.job}
            </Button>
          ))}
        </div>

        <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              name="avatar"
              control={form.control}
              render={({ field }) => (
                <Item size="xs">
                  <ItemMedia>
                    <ChatAvatar seed={field.value} className="size-10" />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>Face</ItemTitle>
                    <ItemDescription>
                      Shuffle until you find one you like.
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => field.onChange(nanoid())}
                    >
                      <ShuffleIcon data-icon="inline-start" />
                      Shuffle
                    </Button>
                  </ItemActions>
                </Item>
              )}
            />
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${FORM_ID}-name`}>Name</FieldLabel>
                  <Input
                    {...field}
                    id={`${FORM_ID}-name`}
                    aria-invalid={fieldState.invalid}
                    placeholder="Ada"
                    autoComplete="off"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="job"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${FORM_ID}-job`}>Job</FieldLabel>
                  <Input
                    {...field}
                    id={`${FORM_ID}-job`}
                    aria-invalid={fieldState.invalid}
                    placeholder="Research assistant"
                    autoComplete="off"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="instructions"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${FORM_ID}-instructions`}>
                    How it should work
                  </FieldLabel>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    id={`${FORM_ID}-instructions`}
                    aria-invalid={fieldState.invalid}
                    placeholder="Answer briefly, cite sources, and ask before running anything destructive."
                    className="min-h-24"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </FieldGroup>
        </form>

        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cancel
          </DialogClose>
          <Button type="submit" form={FORM_ID} disabled={isPending}>
            {isPending && <Spinner data-icon="inline-start" />}
            Create bot
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
