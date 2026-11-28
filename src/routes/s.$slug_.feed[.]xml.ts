import {createFileRoute} from '@tanstack/react-router';
import {merchantFeed} from '@/lib/merchant.server';
export const Route=createFileRoute('/s/$slug_/feed.xml')({server:{handlers:{GET:({params})=>merchantFeed(params.slug)}}});