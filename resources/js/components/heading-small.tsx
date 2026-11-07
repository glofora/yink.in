import Heading from '@/components/heading';

export default function HeadingSmall({
    title,
    description,
}: {
    title: string;
    description?: string;
}) {
    return <Heading variant="small" title={title} description={description} />;
}

