(function () {
    function el(tag, attrs, children) {
        const node = document.createElement(tag);
        if (attrs) Object.keys(attrs).forEach(k => node.setAttribute(k, attrs[k]));
        (children || []).forEach(c => node.appendChild(c));
        return node;
    }

    function inputRow(labelText, inputEl) {
        const row = document.createElement('div');
        row.className = 'bb-row';
        const label = document.createElement('label');
        label.className = 'bb-label';
        label.textContent = labelText;
        label.appendChild(inputEl);
        row.appendChild(label);
        return row;
    }

    function createText(id) {
        const input = document.createElement('input');
        input.type = 'text';
        input.id = id;
        input.name = id;
        input.className = 'regular-text';
        return input;
    }

    function createSelect(id) {
        const sel = document.createElement('select');
        sel.id = id;
        sel.name = id;
        return sel;
    }

    function createCheckbox(id) {
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = id;
        input.name = id;
        return input;
    }

    async function fetchJson(url, opts = {}) {
        const res = await fetch(url, Object.assign({ credentials: 'same-origin' }, opts));
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error((data && data.message) || 'Request failed');
        return data;
    }

    document.addEventListener('DOMContentLoaded', function () {
        // Config injected by PHP via wp_localize_script
        const conf = window.WP_CHATBOT_ADMIN || {};
        const apiRoot = conf.apiRoot || (window.location.origin + '/wp-json/chatbot/v1');
        const nonce = conf.nonce || '';
        // Only use the adminUrl provided by PHP; do not build a fallback from pathname.
        const adminUrl = conf.adminUrl || null;

        // Attach seed button handler (button lives in the admin header)
        const seedBtn = document.getElementById('blanc-chatbot-seed');
        if (seedBtn) {
            seedBtn.addEventListener('click', async function (e) {
                e.preventDefault();
                if (!confirm('Insert sample FAQs & docs?')) return;
                try {
                    const res = await fetch(apiRoot + '/seed', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': nonce },
                        body: JSON.stringify({})
                    });
                    if (!res.ok) {
                        const data = await res.json().catch(() => null);
                        throw new Error((data && data.message) || 'Request failed');
                    }

                    // Prefer switching the SPA to the FAQ view without a full page reload.
                    const faqBtn = document.querySelector('.bb-tabs button:nth-child(2)');
                    if (faqBtn) {
                        faqBtn.click();
                    } else if (adminUrl) {
                        // Fallback: redirect only if adminUrl is explicitly provided
                        window.location.href = adminUrl;
                    } else {
                        // No redirect available; show a brief success message
                        try { alert('Sample data inserted.'); } catch (e) { /* ignore */ }
                    }
                } catch (err) {
                    alert('Failed to insert sample data');
                    console.error(err);
                }
            });
        }

        const root = document.getElementById('blanc-chatbot-settings-app');
        if (!root) return;

        const container = document.createElement('div');
        container.className = 'bb-admin';

        // Internal tab bar for the custom admin app
        const tabs = document.createElement('div');
        tabs.className = 'bb-tabs';
        const tabButtons = ['Settings', 'FAQ', 'Documents', 'Conversations'].map(function (t) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'button';
            btn.textContent = t;
            return btn;
        });
        tabButtons.forEach(b => tabs.appendChild(b));
        container.appendChild(tabs);

        const content = document.createElement('div');
        content.className = 'bb-content';
        container.appendChild(content);

        // Renderers
        async function renderSettings() {
            content.innerHTML = '';
            const status = el('div', { class: 'bb-status' }, []);
            content.appendChild(status);

            // load current settings from API
            let initial = conf.settings || {};
            try {
                initial = await fetchJson(apiRoot + '/settings', { headers: { 'X-WP-Nonce': nonce } });
            } catch (e) {
                // fall back to localized
            }

            const autoEl = createCheckbox('auto_render');
            autoEl.checked = !!initial.auto_render;
            content.appendChild(inputRow('Render widget sitewide', autoEl));

            const collectEl = createCheckbox('collect_name_email');
            collectEl.checked = !!initial.collect_name_email;
            content.appendChild(inputRow('Collect contact details', collectEl));

            const widgetTitle = createText('widget_title');
            widgetTitle.value = initial.widget_title || '';
            content.appendChild(inputRow('Widget title', widgetTitle));

            const botName = createText('bot_name');
            botName.value = initial.bot_name || '';
            content.appendChild(inputRow('Bot name', botName));

            const launcherText = createText('launcher_text');
            launcherText.value = initial.launcher_text || initial.widget_title || '';
            content.appendChild(inputRow('Launcher text', launcherText));

            const welcome = createText('welcome_message');
            welcome.value = initial.welcome_message || '';
            content.appendChild(inputRow('Welcome message', welcome));

            const placeholder = createText('input_placeholder');
            placeholder.value = initial.input_placeholder || '';
            content.appendChild(inputRow('Input placeholder', placeholder));

            const chatColor = createText('chat_color');
            chatColor.value = initial.chat_color || '#21759b';
            content.appendChild(inputRow('Chat color', chatColor));

            const chatAvatarUrl = createText('chat_avatar_url');
            chatAvatarUrl.value = initial.chat_avatar_url || '';
            content.appendChild(inputRow('Chat avatar URL', chatAvatarUrl));

            const launcherAvatarUrl = createText('launcher_avatar_url');
            launcherAvatarUrl.value = initial.launcher_avatar_url || '';
            content.appendChild(inputRow('Launcher avatar URL', launcherAvatarUrl));

            const providerSelect = createSelect('llm_provider');
            const optOpen = document.createElement('option'); optOpen.value = 'openai'; optOpen.text = 'OpenAI / OpenAI-compatible';
            const optOllama = document.createElement('option'); optOllama.value = 'ollama'; optOllama.text = 'Ollama (local)';
            providerSelect.appendChild(optOpen); providerSelect.appendChild(optOllama);
            providerSelect.value = initial.llm_provider || (conf.settings && conf.settings.llm_provider) || 'openai';
            content.appendChild(inputRow('LLM provider', providerSelect));

            const llmEndpoint = createText('llm_endpoint');
            llmEndpoint.value = initial.llm_endpoint || '';
            const endpointRow = inputRow('LLM endpoint', llmEndpoint);
            const epDesc = document.createElement('p'); epDesc.className = 'description';
            epDesc.textContent = 'OpenAI-compatible chat completions endpoint. This can point to OpenAI, Azure OpenAI, Ollama proxies, or another compatible backend.';
            endpointRow.querySelector('label').appendChild(epDesc);
            content.appendChild(endpointRow);

            const llmKey = createText('llm_api_key');
            llmKey.value = initial.llm_api_key || '';
            content.appendChild(inputRow('LLM API key', llmKey));

            const llmModel = createText('llm_model');
            llmModel.value = initial.llm_model || '';
            content.appendChild(inputRow('LLM model', llmModel));

            const sysRow = document.createElement('div');
            sysRow.className = 'bb-row';
            const sysLabel = document.createElement('label');
            sysLabel.textContent = 'System prompt';
            const sysArea = document.createElement('textarea');
            sysArea.id = 'llm_system_prompt';
            sysArea.rows = 6;
            sysArea.className = 'large-text';
            sysArea.value = initial.llm_system_prompt || '';
            sysLabel.appendChild(sysArea);
            sysRow.appendChild(sysLabel);
            content.appendChild(sysRow);

            const saveBtn = document.createElement('button');
            saveBtn.className = 'button button-primary';
            saveBtn.type = 'button';
            saveBtn.textContent = 'Save settings';
            saveBtn.addEventListener('click', async function () {
                status.textContent = 'Saving...';
                const payload = {
                    auto_render: autoEl.checked ? 1 : 0,
                    collect_name_email: collectEl.checked ? 1 : 0,
                    widget_title: widgetTitle.value,
                    launcher_text: launcherText.value,
                    welcome_message: welcome.value,
                    input_placeholder: placeholder.value,
                    chat_color: chatColor.value,
                    chat_avatar_url: chatAvatarUrl.value,
                    launcher_avatar_url: launcherAvatarUrl.value,
                    llm_provider: providerSelect.value,
                    llm_endpoint: llmEndpoint.value,
                    llm_api_key: llmKey.value,
                    llm_model: llmModel.value,
                    llm_system_prompt: sysArea.value
                    ,
                    bot_name: botName.value
                };
                try {
                    await fetchJson(apiRoot + '/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': nonce },
                        body: JSON.stringify(payload)
                    });
                    status.textContent = 'Saved.';
                    setTimeout(() => status.textContent = '', 2500);
                } catch (err) {
                    status.textContent = 'Error saving settings.';
                    console.error(err);
                }
            });
            content.appendChild(saveBtn);

            // Update endpoint description based on provider
            function updateEndpointDesc() {
                if (providerSelect.value === 'ollama') {
                    epDesc.textContent = 'Ollama host or generate API (e.g. http://localhost:11434 or http://localhost:11434/api/generate).';
                } else {
                    epDesc.textContent = 'OpenAI-compatible chat completions endpoint. This can point to OpenAI, Azure OpenAI, Ollama proxies, or another compatible backend.';
                }
            }
            providerSelect.addEventListener('change', updateEndpointDesc);
            updateEndpointDesc();
        }

        async function renderFaqs() {
            content.innerHTML = '';
            const status = el('div', { class: 'bb-status' }, []);
            content.appendChild(status);

            // add form
            const form = document.createElement('div');
            form.className = 'bb-form';
            const q = createText('faq_question');
            const a = document.createElement('textarea'); a.rows = 4; a.className = 'large-text';
            const order = createText('faq_sort'); order.value = '0';
            form.appendChild(inputRow('Question', q));
            form.appendChild(inputRow('Answer', a));
            form.appendChild(inputRow('Sort order', order));
            const addBtn = document.createElement('button'); addBtn.className = 'button'; addBtn.textContent = 'Add FAQ';
            addBtn.addEventListener('click', async function () {
                status.textContent = 'Adding...';
                try {
                    await fetchJson(apiRoot + '/faqs', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': nonce },
                        body: JSON.stringify({ question: q.value, answer: a.value, sort_order: parseInt(order.value || 0, 10) })
                    });
                    status.textContent = 'Added.';
                    renderFaqs();
                } catch (err) {
                    status.textContent = 'Error adding FAQ.'; console.error(err);
                }
            });
            form.appendChild(addBtn);
            content.appendChild(form);

            // list
            try {
                const faqs = await fetchJson(apiRoot + '/faqs', { headers: { 'X-WP-Nonce': nonce } });
                const table = document.createElement('table'); table.className = 'widefat striped';
                const thead = document.createElement('thead'); thead.innerHTML = '<tr><th>ID</th><th>Question</th><th>Answer</th><th>Order</th><th>Action</th></tr>';
                table.appendChild(thead);
                const tbody = document.createElement('tbody');
                if (!faqs || faqs.length === 0) {
                    const tr = document.createElement('tr'); tr.innerHTML = '<td colspan="5">No FAQs yet.</td>';
                    tbody.appendChild(tr);
                } else {
                    faqs.forEach(function (f) {
                        const tr = document.createElement('tr');
                        tr.innerHTML = '<td>' + f.id + '</td><td>' + escapeHtml(f.question) + '</td><td>' + escapeHtml(f.answer) + '</td><td>' + (f.sort_order || 0) + '</td><td></td>';
                        const td = tr.querySelector('td:last-child');
                        const del = document.createElement('button'); del.className = 'button delete'; del.textContent = 'Delete';
                        del.addEventListener('click', async function () {
                            if (!confirm('Delete this FAQ?')) return;
                            try {
                                await fetchJson(apiRoot + '/faqs/' + f.id, { method: 'DELETE', headers: { 'X-WP-Nonce': nonce } });
                                renderFaqs();
                            } catch (err) { status.textContent = 'Error deleting.'; console.error(err); }
                        });
                        td.appendChild(del);
                        tbody.appendChild(tr);
                    });
                }
                table.appendChild(tbody);
                content.appendChild(table);
            } catch (err) {
                status.textContent = 'Error loading FAQs.'; console.error(err);
            }
        }

        async function renderDocuments() {
            content.innerHTML = '';
            const status = el('div', { class: 'bb-status' }, []);
            content.appendChild(status);

            const manualForm = document.createElement('div');
            manualForm.className = 'bb-form';
            const title = createText('doc_title');
            const source = createText('doc_source');
            const contentArea = document.createElement('textarea'); contentArea.rows = 8; contentArea.className = 'large-text';
            manualForm.appendChild(inputRow('Title', title));
            manualForm.appendChild(inputRow('Source label', source));
            manualForm.appendChild(inputRow('Content', contentArea));
            const addBtn = document.createElement('button'); addBtn.className = 'button'; addBtn.textContent = 'Save document';
            addBtn.addEventListener('click', async function () {
                status.textContent = 'Saving...';
                try {
                    await fetchJson(apiRoot + '/documents', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': nonce }, body: JSON.stringify({ title: title.value, source_label: source.value, content: contentArea.value }) });
                    status.textContent = 'Saved.';
                    await loadDocuments();
                } catch (err) { status.textContent = 'Error saving.'; console.error(err); }
            });
            manualForm.appendChild(addBtn);
            content.appendChild(manualForm);

            const importSection = document.createElement('div');
            importSection.className = 'bb-form';
            const importHeading = document.createElement('h3');
            importHeading.textContent = 'Import from WordPress content';
            importSection.appendChild(importHeading);

            const importDescription = document.createElement('p');
            importDescription.className = 'description';
            importDescription.textContent = 'Import published pages, posts, or supported custom post types. Imported items will refresh when the original WordPress content changes.';
            importSection.appendChild(importDescription);

            const typeSelect = createSelect('source_post_type');
            const searchInput = createText('source_search');
            searchInput.placeholder = 'Search published content';
            importSection.appendChild(inputRow('Content type', typeSelect));
            importSection.appendChild(inputRow('Search title', searchInput));

            const importActions = document.createElement('div');
            importActions.className = 'bb-row';
            const browseBtn = document.createElement('button');
            browseBtn.className = 'button';
            browseBtn.type = 'button';
            browseBtn.textContent = 'Browse content';
            importActions.appendChild(browseBtn);
            importSection.appendChild(importActions);

            const importResults = document.createElement('div');
            importSection.appendChild(importResults);
            content.appendChild(importSection);

            const documentsWrap = document.createElement('div');
            content.appendChild(documentsWrap);

            function renderImportedBadge(doc) {
                if (doc.source_type === 'wordpress_post') {
                    return 'Imported: ' + escapeHtml(doc.source_post_type || 'post');
                }

                return 'Manual';
            }

            async function importPost(postId) {
                status.textContent = 'Importing...';
                try {
                    await fetchJson(apiRoot + '/wordpress-content/import', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': nonce },
                        body: JSON.stringify({ post_id: postId })
                    });
                    status.textContent = 'Imported.';
                    await Promise.all([loadCandidates(), loadDocuments()]);
                } catch (err) {
                    status.textContent = 'Error importing source.';
                    console.error(err);
                }
            }

            async function refreshDocument(documentId) {
                status.textContent = 'Refreshing...';
                try {
                    await fetchJson(apiRoot + '/documents/' + documentId + '/refresh', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': nonce },
                        body: JSON.stringify({})
                    });
                    status.textContent = 'Refreshed.';
                    await Promise.all([loadCandidates(), loadDocuments()]);
                } catch (err) {
                    status.textContent = 'Error refreshing source.';
                    console.error(err);
                }
            }

            async function loadCandidates() {
                importResults.innerHTML = '';
                status.textContent = 'Loading content...';
                try {
                    const params = new URLSearchParams({ post_type: typeSelect.value || 'page', per_page: '15' });
                    if (searchInput.value.trim()) {
                        params.set('search', searchInput.value.trim());
                    }

                    const payload = await fetchJson(apiRoot + '/wordpress-content?' + params.toString(), {
                        headers: { 'X-WP-Nonce': nonce }
                    });

                    const items = (payload && payload.items) || [];
                    if (!items.length) {
                        importResults.textContent = 'No published content found for this filter.';
                        status.textContent = '';
                        return;
                    }

                    const table = document.createElement('table');
                    table.className = 'widefat striped';
                    const thead = document.createElement('thead');
                    thead.innerHTML = '<tr><th>ID</th><th>Title</th><th>Updated</th><th>URL</th><th>Action</th></tr>';
                    table.appendChild(thead);
                    const tbody = document.createElement('tbody');

                    items.forEach(function (item) {
                        const tr = document.createElement('tr');
                        tr.innerHTML = '<td>' + item.id + '</td><td>' + escapeHtml(item.title || '') + '</td><td>' + escapeHtml(item.modified || '') + '</td><td></td><td></td>';
                        const urlCell = tr.children[3];
                        if (item.url) {
                            const link = document.createElement('a');
                            link.href = item.url;
                            link.target = '_blank';
                            link.rel = 'noopener noreferrer';
                            link.textContent = item.url;
                            urlCell.appendChild(link);
                        }

                        const actionCell = tr.children[4];
                        const importBtn = document.createElement('button');
                        importBtn.type = 'button';
                        importBtn.className = 'button';
                        importBtn.textContent = item.imported_document_id ? 'Update source' : 'Import source';
                        importBtn.addEventListener('click', function () {
                            importPost(item.id);
                        });
                        actionCell.appendChild(importBtn);
                        tbody.appendChild(tr);
                    });

                    table.appendChild(tbody);
                    importResults.appendChild(table);
                    status.textContent = '';
                } catch (err) {
                    status.textContent = 'Error loading WordPress content.';
                    console.error(err);
                }
            }

            async function loadDocuments() {
                documentsWrap.innerHTML = '';
                try {
                    const docs = await fetchJson(apiRoot + '/documents', { headers: { 'X-WP-Nonce': nonce } });
                    const heading = document.createElement('h3');
                    heading.textContent = 'Saved documents';
                    documentsWrap.appendChild(heading);

                    const table = document.createElement('table');
                    table.className = 'widefat striped';
                    const thead = document.createElement('thead');
                    thead.innerHTML = '<tr><th>ID</th><th>Title</th><th>Source</th><th>Type</th><th>Excerpt</th><th>Action</th></tr>';
                    table.appendChild(thead);
                    const tbody = document.createElement('tbody');

                    if (!docs || docs.length === 0) {
                        const tr = document.createElement('tr');
                        tr.innerHTML = '<td colspan="6">No documents yet.</td>';
                        tbody.appendChild(tr);
                    } else {
                        docs.forEach(function (d) {
                            const tr = document.createElement('tr');
                            tr.innerHTML = '<td>' + d.id + '</td><td>' + escapeHtml(d.title) + '</td><td></td><td>' + renderImportedBadge(d) + '</td><td>' + escapeHtml(d.excerpt || '') + '</td><td></td>';

                            const sourceCell = tr.children[2];
                            const sourceText = document.createElement('div');
                            sourceText.textContent = d.source_label || '';
                            sourceCell.appendChild(sourceText);
                            if (d.source_url) {
                                const sourceLink = document.createElement('a');
                                sourceLink.href = d.source_url;
                                sourceLink.target = '_blank';
                                sourceLink.rel = 'noopener noreferrer';
                                sourceLink.textContent = d.source_url;
                                sourceCell.appendChild(sourceLink);
                            }

                            const actionCell = tr.children[5];
                            if (d.source_type === 'wordpress_post') {
                                const refreshBtn = document.createElement('button');
                                refreshBtn.className = 'button';
                                refreshBtn.type = 'button';
                                refreshBtn.textContent = 'Refresh';
                                refreshBtn.addEventListener('click', function () {
                                    refreshDocument(d.id);
                                });
                                actionCell.appendChild(refreshBtn);
                            }

                            const del = document.createElement('button');
                            del.className = 'button delete';
                            del.type = 'button';
                            del.textContent = 'Delete';
                            del.addEventListener('click', async function () {
                                if (!confirm('Delete this document?')) return;
                                try {
                                    await fetchJson(apiRoot + '/documents/' + d.id, { method: 'DELETE', headers: { 'X-WP-Nonce': nonce } });
                                    await Promise.all([loadCandidates(), loadDocuments()]);
                                } catch (err) {
                                    status.textContent = 'Error deleting.';
                                    console.error(err);
                                }
                            });
                            actionCell.appendChild(del);
                            tbody.appendChild(tr);
                        });
                    }

                    table.appendChild(tbody);
                    documentsWrap.appendChild(table);
                } catch (err) {
                    status.textContent = 'Error loading documents.';
                    console.error(err);
                }
            }

            browseBtn.addEventListener('click', loadCandidates);
            searchInput.addEventListener('keydown', function (event) {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    loadCandidates();
                }
            });

            try {
                const postTypes = await fetchJson(apiRoot + '/wordpress-content/types', { headers: { 'X-WP-Nonce': nonce } });
                typeSelect.innerHTML = '';
                (postTypes || []).forEach(function (postType) {
                    const option = document.createElement('option');
                    option.value = postType.slug;
                    option.textContent = postType.plural_label || postType.label || postType.slug;
                    typeSelect.appendChild(option);
                });

                if ([].slice.call(typeSelect.options).some(function (option) { return option.value === 'page'; })) {
                    typeSelect.value = 'page';
                }
            } catch (err) {
                status.textContent = 'Error loading content types.';
                console.error(err);
            }

            await Promise.all([loadCandidates(), loadDocuments()]);
        }

        async function renderConversations() {
            content.innerHTML = '';
            const status = el('div', { class: 'bb-status' }, []);
            content.appendChild(status);
            try {
                const convs = await fetchJson(apiRoot + '/conversations', { headers: { 'X-WP-Nonce': nonce } });
                const table = document.createElement('table'); table.className = 'widefat striped';
                const thead = document.createElement('thead'); thead.innerHTML = '<tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Helpful</th><th>IP</th><th>Started</th><th>Ended</th><th>Messages</th><th>Notified</th><th>Action</th></tr>';
                table.appendChild(thead);
                const tbody = document.createElement('tbody');
                if (!convs || convs.length === 0) { const tr = document.createElement('tr'); tr.innerHTML = '<td colspan="11">No conversations yet.</td>'; tbody.appendChild(tr); }
                else {
                    convs.forEach(function (c) {
                        const tr = document.createElement('tr');
                        tr.innerHTML = '<td>' + c.id + '</td><td>' + escapeHtml(c.user_name || '') + '</td><td>' + escapeHtml(c.user_email || '') + '</td><td>' + escapeHtml(c.phone || '') + '</td><td>' + escapeHtml(c.helpful_feedback ? c.helpful_feedback.charAt(0).toUpperCase() + c.helpful_feedback.slice(1) : '') + '</td><td>' + escapeHtml(c.ip_address || '') + '</td><td>' + escapeHtml(c.started_at || '') + '</td><td>' + escapeHtml(c.ended_at || '') + '</td><td>' + (c.messages || 0) + '</td><td>' + (c.owner_notified ? 'Yes' : 'No') + '</td><td></td>';
                        const td = tr.querySelector('td:last-child');
                        const view = document.createElement('button'); view.className = 'button'; view.textContent = 'View';
                        view.addEventListener('click', async function () {
                            try {
                                const data = await fetchJson(apiRoot + '/conversations/' + c.id, { headers: { 'X-WP-Nonce': nonce } });
                                showConversationDetail(data);
                            } catch (err) { status.textContent = 'Error loading conversation.'; }
                        });
                        const del = document.createElement('button'); del.className = 'button delete'; del.textContent = 'Delete';
                        del.addEventListener('click', async function () { if (!confirm('Delete this conversation?')) return; try { await fetchJson(apiRoot + '/conversations/' + c.id, { method: 'DELETE', headers: { 'X-WP-Nonce': nonce } }); renderConversations(); } catch (err) { status.textContent = 'Error deleting.'; } });
                        td.appendChild(view); td.appendChild(del);
                        tbody.appendChild(tr);
                    });
                }
                table.appendChild(tbody);
                content.appendChild(table);
            } catch (err) { status.textContent = 'Error loading conversations.'; console.error(err); }
        }

        function showConversationDetail(data) {
            content.innerHTML = '';
            const back = document.createElement('button'); back.className = 'button'; back.textContent = 'Back'; back.addEventListener('click', renderConversations);
            content.appendChild(back);
            const conv = data.conversation;
            const hdr = document.createElement('div'); hdr.innerHTML = '<h2>Conversation #' + conv.id + '</h2><p><strong>Name:</strong> ' + escapeHtml(conv.user_name || '') + '<br/><strong>Email:</strong> ' + escapeHtml(conv.user_email || '') + '<br/><strong>Phone:</strong> ' + escapeHtml(conv.phone || '') + '<br/><strong>Helpful:</strong> ' + escapeHtml(conv.helpful_feedback ? conv.helpful_feedback.charAt(0).toUpperCase() + conv.helpful_feedback.slice(1) : 'Not provided') + '<br/><strong>IP:</strong> ' + escapeHtml(conv.ip_address || '') + '<br/><strong>Browser:</strong> ' + escapeHtml(conv.browser_info || '') + '</p>';
            content.appendChild(hdr);
            const msgs = document.createElement('div'); msgs.className = 'chatbot-messages';
            (data.messages || []).forEach(function (m) { const elm = document.createElement('div'); elm.innerHTML = '<strong>' + escapeHtml(m.sender.toUpperCase()) + ' (' + escapeHtml(m.created_at) + '):</strong><br/>' + escapeHtml(m.message).replace(/\n/g, '<br/>'); msgs.appendChild(elm); });
            content.appendChild(msgs);
        }

        function escapeHtml(s) { if (s === null || s === undefined) return ''; return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }

        // Render content based on the active WP admin tab (query param `tab`).
        function getActiveWPTab() {
            try {
                const params = new URLSearchParams(window.location.search);
                return (params.get('tab') || 'settings').toLowerCase();
            } catch (e) {
                return 'settings';
            }
        }

        // attach tab handlers
        const handlers = [renderSettings, renderFaqs, renderDocuments, renderConversations];
        tabButtons.forEach(function (btn, idx) { btn.addEventListener('click', function () { handlers[idx](); tabButtons.forEach(b => b.classList.remove('active')); btn.classList.add('active'); }); });

        // default tab can be driven by WP `tab` query param if present
        const active = getActiveWPTab();
        const indexMap = { settings: 0, faq: 1, docs: 2, conversations: 3 };
        const index = (indexMap[active] !== undefined) ? indexMap[active] : 0;
        tabButtons[index].classList.add('active');
        handlers[index]();

        root.appendChild(container);
    });
})();
