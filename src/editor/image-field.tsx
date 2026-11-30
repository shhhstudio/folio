import {useEditorLanguage} from './language';
import {Button, Image, FileUpload, SimpleGrid, Stack, Text} from '@chakra-ui/react';
import {useEffect, useId, useState} from 'react';

type Media = {label: string; url: string};
const maxFileSize = 12 * 1024 * 1024;
const invalidFileMessage = 'Import impossible. Choisis un JPEG, PNG ou WebP de moins de 12 Mo.';

export function ImageField({value, onChange, library, allowUpload = true}: {
  value: string; onChange: (value: string) => void; library?: Media[]; allowUpload?: boolean;
}) {
  const {t}=useEditorLanguage();
  const id = useId();
  const [media, setMedia] = useState<Media[]>(library ?? []);
  const [status, setStatus] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (library) {setMedia(library); return;}
    fetch('/api/media').then(response => response.json()).then(setMedia).catch(() => setStatus('Bibliothèque indisponible'));
  }, [library]);

  async function upload(file: File) {
    setUploading(true);
    setStatus('Importation…');
    try {
      const response = await fetch('/api/media', {
        method: 'POST', headers: {'Content-Type': 'application/octet-stream', 'X-Studio-Request': '1'}, body: file,
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      setMedia(previous => previous.some(entry => entry.url === result.url) ? previous : [...previous, {label: file.name, url: result.url}]);
      onChange(result.url);
      setStatus('Photo ajoutée. Enregistre la page pour conserver son emplacement.');
    } catch {
      setStatus(invalidFileMessage);
    } finally {
      setUploading(false);
    }
  }

  return <Stack gap="3" minW="0">
    <Text id={id} fontWeight="medium">{t("Photographie")}</Text>
    <SimpleGrid columns={3} gap="2" maxH="48" overflowY="auto" p="1" role="group" aria-labelledby={id}>
      <Button size="xs" variant={!value ? 'subtle' : 'outline'} aria-pressed={!value} onClick={() => onChange('')}>{t("Aucune")}</Button>
      {media.map(entry => <Button key={entry.url} size="xs" variant={value === entry.url ? 'subtle' : 'outline'}
        p="0" minW="0" height="auto" display="grid" gap="0" overflow="hidden" title={entry.label}
        aria-label={t('Choisir {name}',{name:entry.label})} aria-pressed={value === entry.url} onClick={() => onChange(entry.url)}>
        <Image src={entry.url} alt="" loading="lazy" w="full" aspectRatio="3/2" objectFit="cover"/>
        <Text truncate px="1" py="0.5">{entry.label.replace(/\.webp$/, '')}</Text>
      </Button>)}
    </SimpleGrid>
    {value && <Image src={value} alt={t("Photo sélectionnée")} w="full" maxH="36" objectFit="cover" rounded="md"/>}
    {allowUpload && <FileUpload.Root maxFiles={1} maxFileSize={maxFileSize} accept={['image/jpeg', 'image/png', 'image/webp']}
      acceptedFiles={[]} disabled={uploading} onFileAccept={({files: [file]}) => {if (file) void upload(file);}}
      onFileReject={() => setStatus(invalidFileMessage)}>
      <FileUpload.HiddenInput/>
      <FileUpload.Trigger asChild><Button size="sm" variant="outline" loading={uploading}>{t("Ajouter une photo")}</Button></FileUpload.Trigger>
    </FileUpload.Root>}
    <Text textStyle="xs" color="fg.muted" role="status">{t(status)}</Text>
  </Stack>;
}
