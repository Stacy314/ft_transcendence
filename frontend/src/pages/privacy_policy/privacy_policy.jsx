import Card from '../../components/ui/Card.jsx';
import { Trans, useTranslation } from 'react-i18next';

export default function PrivacyPolicy() {
    const { t } = useTranslation();
    return(
        <main className="mx-full lg:w-10/12">
            <Card>
                <h1 className="text-3xl font-bold mb-4 mt-4 border-b-4">{t('privacy.title')}</h1>

                <p className="italic"><Trans i18nKey="privacy.lastUpdated" components={{ date: <time dateTime="2026-11-13" /> }} /></p>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.about.heading')}</h2>

                    <p>{t('privacy.about.paragraph1')}</p>

                    <p>{t('privacy.about.paragraph2')}</p>

                    <p><Trans i18nKey="privacy.about.paragraph3" components={{ em: <em /> }} /></p>

                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.collection.heading')}</h2>

                    <p>{t('privacy.collection.paragraph1')}</p>

                    <h3 className="text-xl font-bold mb-2">{t('privacy.collection.subheading1')}</h3>

                    <p>{t('privacy.collection.paragraph2')}</p>

                    <ul className="list-disc ml-4 mb-2">
                        <li>{t('privacy.collection.item1')}</li>
                        <li>{t('privacy.collection.item2')}</li>
                        <li>{t('privacy.collection.item3')}</li>
                        <li>{t('privacy.collection.item4')}</li>
                        <li>{t('privacy.collection.item5')}</li>
                        <li>{t('privacy.collection.item6')}</li>
                    </ul>

                    <h3 className="text-xl font-bold mb-2">{t('privacy.collection.subheading2')}</h3>

                    <p>{t('privacy.collection.paragraph3')}</p>

                    <ul className="list-disc ml-4 mb-2">
                        <li>{t('privacy.collection.item7')}</li>
                        <li>{t('privacy.collection.item8')}</li>
                        <li>{t('privacy.collection.item9')}</li>
                        <li>{t('privacy.collection.item10')}</li>
                        <li>{t('privacy.collection.item11')}</li>
                    </ul>

                    <p>{t('privacy.collection.paragraph4')}</p>

                    <h3 className="text-xl font-bold mb-2">{t('privacy.collection.subheading3')}</h3>

                    <p>{t('privacy.collection.paragraph5')}</p>

                    <ul className="list-disc ml-4 mb-2">
                        <li>{t('privacy.collection.item12')}</li>
                        <li>{t('privacy.collection.item13')}</li>
                        <li>{t('privacy.collection.item14')}</li>
                        <li>{t('privacy.collection.item15')}</li>
                        <li>{t('privacy.collection.item16')}</li>
                        <li>{t('privacy.collection.item17')}</li>
                        <li>{t('privacy.collection.item18')}</li>
                    </ul>

                    <h3 className="text-xl font-bold mb-2">{t('privacy.collection.subheading4')}</h3>

                    <p>{t('privacy.collection.paragraph6')}</p>

                    <p>{t('privacy.collection.paragraph7')}</p>

                    <p>{t('privacy.collection.paragraph8')}</p>

                    <p>{t('privacy.collection.paragraph9')}</p>

                    <p>{t('privacy.collection.paragraph10')}</p>

                    <h3 className="text-xl font-bold mb-2">{t('privacy.collection.subheading5')}</h3>

                    <p>{t('privacy.collection.paragraph11')}</p>

                    <ul className="list-disc ml-4 mb-2">
                        <li>{t('privacy.collection.item19')}</li>
                        <li>{t('privacy.collection.item20')}</li>
                        <li>{t('privacy.collection.item21')}</li>
                        <li>{t('privacy.collection.item22')}</li>
                        <li>{t('privacy.collection.item23')}</li>
                    </ul>

                    <p>{t('privacy.collection.paragraph12')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.usage.heading')}</h2>

                    <p>{t('privacy.usage.paragraph1')}</p>

                    <ul className="list-disc ml-4 mb-2">
                        <li>{t('privacy.usage.item1')}</li>
                        <li>{t('privacy.usage.item2')}</li>
                        <li>{t('privacy.usage.item3')}</li>
                        <li>{t('privacy.usage.item4')}</li>
                        <li>{t('privacy.usage.item5')}</li>
                        <li>{t('privacy.usage.item6')}</li>
                        <li>{t('privacy.usage.item7')}</li>
                        <li>{t('privacy.usage.item8')}</li>
                        <li>{t('privacy.usage.item9')}</li>
                        <li>{t('privacy.usage.item10')}</li>
                    </ul>

                    <p>{t('privacy.usage.paragraph2')}</p>
                    <p>{t('privacy.usage.paragraph3')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.legalBasis.heading')}</h2>

                    <p>{t('privacy.legalBasis.paragraph1')}</p>

                    <p>{t('privacy.legalBasis.paragraph2')}</p>

                    <ul className="list-disc ml-4 mb-2">
                        <li className="my-2"><Trans i18nKey="privacy.legalBasis.item1" components={{ strong: <strong /> }} /></li>

                        <li className="my-2"><Trans i18nKey="privacy.legalBasis.item2" components={{ strong: <strong /> }} /></li>

                        <li className="my-2"><Trans i18nKey="privacy.legalBasis.item3" components={{ strong: <strong /> }} /></li>
                    </ul>

                    <p>{t('privacy.legalBasis.paragraph3')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.storage.heading')}</h2>

                    <p>{t('privacy.storage.paragraph1')}</p>

                    <ul className="list-disc ml-4 mb-2">
                        <li>{t('privacy.storage.item1')}</li>
                        <li>{t('privacy.storage.item2')}</li>
                        <li>{t('privacy.storage.item3')}</li>
                        <li>{t('privacy.storage.item4')}</li>
                    </ul>

                    <p>{t('privacy.storage.paragraph2')}</p>
                </section>

                <section>
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.sharing.heading')}</h2>

                    <p>{t('privacy.sharing.paragraph1')}</p>

                    <p>{t('privacy.sharing.paragraph2')}</p>

                    <ul className="list-disc ml-4 mb-2">
                        <li>{t('privacy.sharing.item1')}</li>
                        <li>{t('privacy.sharing.item2')}</li>
                        <li>{t('privacy.sharing.item3')}</li>
                        <li>{t('privacy.sharing.item4')}</li>
                    </ul>

                    <p>{t('privacy.sharing.paragraph3')}</p>

                    <p>{t('privacy.sharing.paragraph4')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.retention.heading')}</h2>

                    <p>{t('privacy.retention.paragraph1')}</p>

                    <p>{t('privacy.retention.paragraph2')}</p>

                    <p>{t('privacy.retention.paragraph3')}</p>

                    <p>{t('privacy.retention.paragraph4')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.security.heading')}</h2>

                    <p>{t('privacy.security.paragraph1')}</p>

                    <p>{t('privacy.security.paragraph2')}</p>

                    <ul className="list-disc ml-4 mb-2">
                        <li>{t('privacy.security.item1')}</li>
                        <li>{t('privacy.security.item2')}</li>
                        <li>{t('privacy.security.item3')}</li>
                        <li>{t('privacy.security.item4')}</li>
                        <li>{t('privacy.security.item5')}</li>
                        <li>{t('privacy.security.item6')}</li>
                    </ul>

                    <p>{t('privacy.security.paragraph3')}</p>

                    <p>{t('privacy.security.paragraph4')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.rights.heading')}</h2>

                    <p>{t('privacy.rights.paragraph1')}</p>

                    <ul className="list-disc ml-4 mb-2">
                        <li>{t('privacy.rights.item1')}</li>
                        <li>{t('privacy.rights.item2')}</li>
                        <li>{t('privacy.rights.item3')}</li>
                        <li>{t('privacy.rights.item4')}</li>
                        <li>{t('privacy.rights.item5')}</li>
                        <li>{t('privacy.rights.item6')}</li>
                        <li>{t('privacy.rights.item7')}</li>
                        <li>{t('privacy.rights.item8')}</li>
                    </ul>

                    <p><Trans i18nKey="privacy.rights.paragraph2" components={{ strong: <strong /> }} /></p>

                    <p>{t('privacy.rights.paragraph3')}</p>

                    <p>{t('privacy.rights.paragraph4')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.children.heading')}</h2>

                    <p>{t('privacy.children.paragraph1')}</p>

                    <p>{t('privacy.children.paragraph2')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.thirdParties.heading')}</h2>

                    <p>{t('privacy.thirdParties.paragraph1')}</p>

                    <p>{t('privacy.thirdParties.paragraph2')}</p>

                    <p>{t('privacy.thirdParties.paragraph3')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.changes.heading')}</h2>

                    <p>{t('privacy.changes.paragraph1')}</p>

                    <p>{t('privacy.changes.paragraph2')}</p>
                </section>

                <section className="space-y-2">
                    <h2 className="font-bold mt-4 mb-4 border-b-2 text-2xl">{t('privacy.contact.heading')}</h2>

                    <address className="mb-2"><Trans i18nKey="privacy.contact.address1" components={{ strong: <strong />, br: <br /> }} /></address>

                    <p>{t('privacy.contact.paragraph1')}</p>
                </section>
            </Card>
        </main>
    );
}
