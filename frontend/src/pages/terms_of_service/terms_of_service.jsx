import Card from '../../components/ui/Card.jsx';
import { Trans, useTranslation } from 'react-i18next';

export default function TermsOfService() {
    const { t } = useTranslation();

    return (
        <main className="mx-full lg:w-10/12">
            <Card>
                <h1 className="text-3xl font-bold mb-4 mt-4 border-b-4">{t('terms.title')}</h1>

                <p className="italic"><Trans i18nKey="terms.lastUpdated" components={{ date: <time dateTime="2026-11-13" /> }} /></p>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.about.heading')}</h2>

                    <p>{t('terms.about.paragraph1')}</p>

                    <p>{t('terms.about.paragraph2')}</p>

                    <p>{t('terms.about.paragraph3')}</p>

                    <p>{t('terms.about.paragraph4')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.usage.heading')}</h2>

                    <p>{t('terms.usage.paragraph1')}</p>

                    <p>{t('terms.usage.paragraph2')}</p>

                    <ul className="list-disc ml-4 mb-2">
                    <li>{t('terms.usage.item1')}</li>
                    <li>{t('terms.usage.item2')}</li>
                    <li>{t('terms.usage.item3')}</li>
                    <li>{t('terms.usage.item4')}</li>
                    <li>{t('terms.usage.item5')}</li>
                    <li>{t('terms.usage.item6')}</li>
                    <li>{t('terms.usage.item7')}</li>
                    <li>{t('terms.usage.item8')}</li>
                    </ul>

                    <p>{t('terms.usage.paragraph3')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.accounts.heading')}</h2>

                    <p>{t('terms.accounts.paragraph1')}</p>

                    <p>{t('terms.accounts.paragraph2')}</p>

                    <ul className="list-disc ml-4 mb-2">
                    <li>{t('terms.accounts.item1')}</li>
                    <li>{t('terms.accounts.item2')}</li>
                    <li>{t('terms.accounts.item3')}</li>
                    <li>{t('terms.accounts.item4')}</li>
                    </ul>

                    <p>{t('terms.accounts.paragraph3')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.content.heading')}</h2>

                    <p>{t('terms.content.paragraph1')}</p>

                    <p>{t('terms.content.paragraph2')}</p>

                    <p>{t('terms.content.paragraph3')}</p>

                    <ul className="list-disc ml-4 mb-2">
                    <li>{t('terms.content.item1')}</li>
                    <li>{t('terms.content.item2')}</li>
                    <li>{t('terms.content.item3')}</li>
                    <li>{t('terms.content.item4')}</li>
                    <li>{t('terms.content.item5')}</li>
                    </ul>

                    <p>{t('terms.content.paragraph4')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.games.heading')}</h2>

                    <p>{t('terms.games.paragraph1')}</p>

                    <p>{t('terms.games.paragraph2')}</p>

                    <p>{t('terms.games.paragraph3')}</p>

                    <p>{t('terms.games.paragraph4')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.availability.heading')}</h2>

                    <p>{t('terms.availability.paragraph1')}</p>

                    <p>{t('terms.availability.paragraph2')}</p>

                    <ul className="list-disc ml-4 mb-2">
                    <li>{t('terms.availability.item1')}</li>
                    <li>{t('terms.availability.item2')}</li>
                    <li>{t('terms.availability.item3')}</li>
                    <li>{t('terms.availability.item4')}</li>
                    <li>{t('terms.availability.item5')}</li>
                    <li>{t('terms.availability.item6')}</li>
                    </ul>

                    <p>{t('terms.availability.paragraph3')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.educational.heading')}</h2>

                    <p>{t('terms.educational.paragraph1')}</p>

                    <p>{t('terms.educational.paragraph2')}</p>

                    <p>{t('terms.educational.paragraph3')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.intellectualProperty.heading')}</h2>

                    <p>{t('terms.intellectualProperty.paragraph1')}</p>

                    <p>{t('terms.intellectualProperty.paragraph2')}</p>

                    <p>{t('terms.intellectualProperty.paragraph3')}</p>

                    <p>{t('terms.intellectualProperty.paragraph4')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.thirdParties.heading')}</h2>

                    <p>{t('terms.thirdParties.paragraph1')}</p>

                    <p>{t('terms.thirdParties.paragraph2')}</p>

                    <p>{t('terms.thirdParties.paragraph3')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.privacy.heading')}</h2>

                    <p><Trans i18nKey="terms.privacy.paragraph1" components={{ policyLink: <a href="/privacy" /> }} /></p>

                    <p>{t('terms.privacy.paragraph2')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.disclaimer.heading')}</h2>

                    <p><Trans i18nKey="terms.disclaimer.paragraph1" components={{ em: <em /> }} /></p>

                    <p>{t('terms.disclaimer.paragraph2')}</p>

                    <ul className="list-disc ml-4 mb-2">
                    <li>{t('terms.disclaimer.item1')}</li>
                    <li>{t('terms.disclaimer.item2')}</li>
                    <li>{t('terms.disclaimer.item3')}</li>
                    <li>{t('terms.disclaimer.item4')}</li>
                    <li>{t('terms.disclaimer.item5')}</li>
                    </ul>

                    <p>{t('terms.disclaimer.paragraph3')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.liability.heading')}</h2>

                    <p>{t('terms.liability.paragraph1')}</p>

                    <p>{t('terms.liability.paragraph2')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.termination.heading')}</h2>

                    <p>{t('terms.termination.paragraph1')}</p>

                    <ul className="list-disc ml-4 mb-2">
                    <li>{t('terms.termination.item1')}</li>
                    <li>{t('terms.termination.item2')}</li>
                    <li>{t('terms.termination.item3')}</li>
                    <li>{t('terms.termination.item4')}</li>
                    </ul>

                    <p>{t('terms.termination.paragraph2')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.changes.heading')}</h2>

                    <p>{t('terms.changes.paragraph1')}</p>

                    <p>{t('terms.changes.paragraph2')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('terms.contact.heading')}</h2>

                    <address><Trans i18nKey="terms.contact.address1" components={{ strong: <strong />, br: <br /> }} /></address>

                    <p>{t('terms.contact.paragraph1')}</p>
                </section>
            </Card>
        </main>
    );
}