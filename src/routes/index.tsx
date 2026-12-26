import { createFileRoute } from '@tanstack/react-router'
import { Daybook } from '../daybook'

export const Route = createFileRoute('/')({ component: Daybook })
